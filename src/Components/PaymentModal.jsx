import React, { useState, useEffect } from 'react';
import {
  X, CreditCard, Lock, Check, Phone
} from 'lucide-react';
import {
  getPricingForCountry,
  formatPrice,
  processPayment,
  getPaymentMethodsForCountry,
  sendConfirmationSMS
} from '../utils/paymentService';
import ApiService from '../utils/api';
import toast from 'react-hot-toast';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForPayment(checkoutRequestId) {
  for (let i = 0; i < 20; i += 1) {
    await sleep(3000);
    try {
      const result = await ApiService.getPaymentStatus(checkoutRequestId);
      if (result.status !== 'pending') return result;
    } catch (error) {
      console.error('Payment status check failed:', error);
    }
  }
  return { status: 'timeout', message: 'Payment status is still pending. Please try again later.' };
}

const PaymentModal = ({ isOpen, onClose, onSuccess, userCountry = 'KE', planType = 'initial' }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState('');
  const [step, setStep] = useState(1);

  const [paymentData, setPaymentData] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardName: '',
    phoneNumber: ''
  });

  const pricing = getPricingForCountry(userCountry);
  const amount = planType === 'initial' ? pricing.initial : pricing.monthly;
  const paymentMethods = getPaymentMethodsForCountry(userCountry);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      setStep(1);
      setSelectedMethod('');
      setPaymentData({
        cardNumber: '',
        expiryDate: '',
        cvv: '',
        cardName: '',
        phoneNumber: ''
      });
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const handleInputChange = (e) => {
    let { name, value } = e.target;

    if (name === 'cardNumber') {
      value = value.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim();
      if (value.length > 19) value = value.substr(0, 19);
    }

    if (name === 'expiryDate') {
      value = value.replace(/\D/g, '').replace(/(\d{2})(\d)/, '$1/$2');
      if (value.length > 5) value = value.substr(0, 5);
    }

    if (name === 'cvv') {
      value = value.replace(/\D/g, '');
      if (value.length > 3) value = value.substr(0, 3);
    }

    if (name === 'phoneNumber') {
      value = value.replace(/\D/g, '');
      if (userCountry === 'KE' && value.length > 10) value = value.substr(0, 10);
    }

    setPaymentData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleMethodSelect = (method) => {
    setSelectedMethod(method);
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsProcessing(true);
    setStep(3);

    try {
      if (selectedMethod === 'mpesa') {
        if (userCountry !== 'KE') {
          toast.error('M-Pesa is only available for Kenyan accounts.');
          setStep(2);
          return;
        }

        const initiated = await ApiService.initiatePayment({
          method: 'mpesa',
          planType,
          phoneNumber: paymentData.phoneNumber
        });
        toast.success(initiated.message);

        const result = await waitForPayment(initiated.checkoutRequestId);
        if (result.status === 'completed') {
          toast.success('Payment received!');
          onSuccess({
            transactionId: initiated.transactionId,
            amount: planType === 'initial' ? 1200 : 72,
            currency: 'KES',
            planType,
            method: 'mpesa'
          });
          onClose();
        } else if (result.status === 'timeout') {
          toast('Still waiting for M-Pesa confirmation. If you entered your PIN, your account will activate shortly. Check your M-Pesa SMS before trying again.');
          onClose();
        } else {
          toast.error(result.message || 'Payment was not completed.');
          setStep(2);
        }
        return;
      }

      const paymentPayload = {
        method: selectedMethod,
        amount,
        currency: pricing.currency,
        planType,
        phoneNumber: paymentData.phoneNumber,
        cardData: selectedMethod === 'card' ? {
          cardNumber: paymentData.cardNumber,
          expiryDate: paymentData.expiryDate,
          cvv: paymentData.cvv,
          cardName: paymentData.cardName
        } : null
      };

      const result = await processPayment(paymentPayload);

      if (result.success) {
        if (paymentData.phoneNumber) {
          await sendConfirmationSMS(paymentData.phoneNumber, result.confirmationMessage);
        }

        toast.success(result.message);
        onSuccess({
          transactionId: result.transactionId,
          amount,
          currency: pricing.currency,
          planType,
          method: selectedMethod
        });
        onClose();
      } else {
        toast.error('Payment failed. Please try again.');
        setStep(2);
      }
    } catch (error) {
      console.error('Payment error:', error);
      toast.error('Payment processing error.');
      setStep(2);
    } finally {
      setIsProcessing(false);
    }
  };

  const renderMethodSelection = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-white mb-4">Select Payment Method</h3>
      <div className="grid grid-cols-1 gap-3">
        {paymentMethods.map((method) => (
          <button
            key={method.key}
            onClick={() => handleMethodSelect(method.key)}
            className="flex items-center p-4 bg-slate-700/30 hover:bg-slate-600/40 border border-slate-600/50 hover:border-emerald-500/50 rounded-xl transition-all duration-200 text-left group"
          >
            <div className="text-2xl mr-4">{method.icon}</div>
            <div className="flex-1">
              <div className="text-white font-medium group-hover:text-emerald-300 transition-colors">
                {method.name}
              </div>
              <div className="text-slate-400 text-sm">{method.description}</div>
            </div>
            <div className="text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity">→</div>
          </button>
        ))}
      </div>
    </div>
  );

  const renderMobileMoneyForm = () => (
    <form onSubmit={handleSubmit} className="space-y-6">
      <label className="block text-sm font-medium text-slate-300 mb-2">Your Phone Number</label>
      <div className="relative">
        <Phone className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
        <input
          type="tel"
          name="phoneNumber"
          value={paymentData.phoneNumber}
          onChange={handleInputChange}
          placeholder={userCountry === 'KE' ? '0712345678' : 'Enter phone number'}
          className="w-full pl-12 pr-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400"
          required
        />
      </div>
      <button
        type="submit"
        disabled={isProcessing || !paymentData.phoneNumber}
        className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 disabled:bg-slate-500 text-white py-4 px-4 rounded-xl font-semibold transition-all duration-300"
      >
        Pay {formatPrice(amount, pricing.symbol)}
      </button>
    </form>
  );

  const renderCardForm = () => (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">Card Number</label>
        <div className="relative">
          <CreditCard className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            name="cardNumber"
            value={paymentData.cardNumber}
            onChange={handleInputChange}
            placeholder="1234 5678 9012 3456"
            className="w-full pl-12 pr-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white"
            required
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <input
          type="text"
          name="expiryDate"
          value={paymentData.expiryDate}
          onChange={handleInputChange}
          placeholder="MM/YY"
          className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white"
          required
        />
        <input
          type="text"
          name="cvv"
          value={paymentData.cvv}
          onChange={handleInputChange}
          placeholder="CVV"
          className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white"
          required
        />
      </div>
      <input
        type="text"
        name="cardName"
        value={paymentData.cardName}
        onChange={handleInputChange}
        placeholder="Cardholder Name"
        className="w-full px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white"
        required
      />
      <button
        type="submit"
        disabled={isProcessing}
        className="w-full bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white py-4 px-4 rounded-xl font-semibold transition-all duration-300"
      >
        Pay {formatPrice(amount, pricing.symbol)}
      </button>
    </form>
  );

  const renderProcessing = () => (
    <div className="text-center py-8">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-400 mx-auto mb-6" />
      <h3 className="text-white text-xl font-semibold mb-2">Processing Payment...</h3>
      <p className="text-slate-400 text-sm">
        {['mpesa', 'airtel', 'mtn'].includes(selectedMethod)
          ? 'Check your phone for a prompt.'
          : 'Please wait while we complete your transaction.'}
      </p>
    </div>
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-3xl border border-slate-700/50 max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-slate-700/50 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-white">Complete Payment</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">
          <div className="bg-slate-700/30 rounded-2xl p-4 mb-6 flex justify-between items-center">
            <div>
              <h4 className="text-white font-medium">{planType === 'initial' ? 'T-Safety Activation' : 'Monthly Renewal'}</h4>
              <p className="text-slate-400 text-sm">{planType === 'initial' ? 'One-time setup fee' : 'Subscription fee'}</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-emerald-400">{formatPrice(amount, pricing.symbol)}</p>
              <p className="text-slate-400 text-sm">{pricing.currency}</p>
            </div>
          </div>

          {step === 1 && renderMethodSelection()}
          {step === 2 && (
            <>
              <button onClick={() => setStep(1)} className="text-emerald-400 text-sm mb-4">← Back</button>
              {selectedMethod === 'card' ? renderCardForm() : renderMobileMoneyForm()}
            </>
          )}
          {step === 3 && renderProcessing()}

          {step !== 3 && (
            <div className="flex items-start space-x-3 mt-6 p-4 bg-slate-700/20 rounded-xl">
              <Lock className="h-5 w-5 text-emerald-400 mt-0.5" />
              <p className="text-sm text-slate-300">
                Your transaction is encrypted and processed securely.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;
