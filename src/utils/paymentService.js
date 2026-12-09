// Currency and pricing configuration with payment methods
export const CURRENCY_CONFIG = {
  'US': { currency: 'USD', symbol: '$', initial: 10, monthly: 0.6 },
  'GB': { currency: 'GBP', symbol: '£', initial: 8, monthly: 0.48 },
  'CA': { currency: 'CAD', symbol: 'C$', initial: 13, monthly: 0.78 },
  'AU': { currency: 'AUD', symbol: 'A$', initial: 14, monthly: 0.84 },
  'KE': { currency: 'KES', symbol: 'KSh', initial: 1200, monthly: 72 },
  'UG': { currency: 'UGX', symbol: 'USh', initial: 37000, monthly: 2220 },
  'TZ': { currency: 'TZS', symbol: 'TSh', initial: 23000, monthly: 1380 },
  'NG': { currency: 'NGN', symbol: '₦', initial: 8000, monthly: 480 },
  'GH': { currency: 'GHS', symbol: '₵', initial: 150, monthly: 9 },
  'IN': { currency: 'INR', symbol: '₹', initial: 700, monthly: 42 },
  'ZA': { currency: 'ZAR', symbol: 'R', initial: 180, monthly: 10.8 },
  'ET': { currency: 'ETB', symbol: 'Br', initial: 550, monthly: 33 },
  'CI': { currency: 'XOF', symbol: 'CFA', initial: 6000, monthly: 360 },
  'SN': { currency: 'XOF', symbol: 'CFA', initial: 6000, monthly: 360 },
  'RW': { currency: 'RWF', symbol: 'FRw', initial: 9000, monthly: 540 },
  'ZM': { currency: 'ZMW', symbol: 'ZK', initial: 160, monthly: 9.6 },
  'MW': { currency: 'MWK', symbol: 'MK', initial: 8500, monthly: 510 },
  'PH': { currency: 'PHP', symbol: '₱', initial: 550, monthly: 33 },
  'PK': { currency: 'PKR', symbol: '₨', initial: 2000, monthly: 120 },
  'BD': { currency: 'BDT', symbol: '৳', initial: 850, monthly: 51 },
  'BR': { currency: 'BRL', symbol: 'R$', initial: 50, monthly: 3 },
  'TH': { currency: 'THB', symbol: '฿', initial: 300, monthly: 18 },
  'SG': { currency: 'SGD', symbol: 'S$', initial: 14, monthly: 0.84 },
  'MY': { currency: 'MYR', symbol: 'RM', initial: 40, monthly: 2.4 },
  'CN': { currency: 'CNY', symbol: '¥', initial: 70, monthly: 4.2 },
  'HK': { currency: 'HKD', symbol: 'HK$', initial: 80, monthly: 4.8 },
  'ZW': { currency: 'ZWL', symbol: 'Z$', initial: 1800, monthly: 108 }
};

export const PAYMENT_METHODS = Object.fromEntries([
  ['mpesa', 'M-Pesa'], ['airtel', 'Airtel Money'], ['mtn', 'MTN Mobile Money'], ['vodafone', 'Vodafone Cash'],
  ['tigo', 'Tigo Pesa'], ['telebirr', 'Telebirr'], ['orange', 'Orange Money'], ['card', 'Credit/Debit Card'],
  ['paypal', 'PayPal'], ['bank', 'Bank Transfer'], ['upi', 'UPI'], ['paytm', 'Paytm'], ['phonepe', 'PhonePe'],
  ['gpay', 'Google Pay'], ['alipay', 'Alipay'], ['wechat', 'WeChat Pay'], ['pix', 'PIX'], ['gcash', 'GCash'],
  ['paymaya', 'PayMaya'], ['grabpay', 'GrabPay'], ['promptpay', 'PromptPay'], ['bkash', 'bKash'],
  ['nagad', 'Nagad'], ['easypaisa', 'EasyPaisa'], ['jazzcash', 'JazzCash'], ['ecocash', 'EcoCash']
].map(([key, name]) => [
  key,
  {
    name,
    icon: '📱',
    description: `Pay with ${name}`,
    countries: 'all'
  }
]));

export const T_SAFETY_PAYMENT_NUMBER = '0745694981';

export const getPricingForCountry = (countryCode) => {
  return CURRENCY_CONFIG[countryCode] || CURRENCY_CONFIG['US'];
};

export const formatPrice = (amount, currencySymbol) => {
  return `${currencySymbol}${amount.toLocaleString()}`;
};

export const getPaymentMethodsForCountry = (countryCode) => {
  if (countryCode === 'KE') {
    return [{ key: 'mpesa', ...PAYMENT_METHODS.mpesa }];
  }
  return [];
};

export const processMpesaPayment = (phoneNumber, amount, callback) => {
  console.log(`Initiating M-Pesa payment of ${amount} to ${phoneNumber}`);
  setTimeout(() => {
    const success = true;
    if (success) {
      callback({ success: true, message: 'M-Pesa payment successful.' });
    } else {
      callback({ success: false, message: 'M-Pesa payment failed.' });
    }
  }, 1500);
};

export const sendConfirmationSMS = (phoneNumber, message) => {
  console.log(`Sending SMS to ${phoneNumber}: ${message}`);
  return Promise.resolve();
};

export const processPayment = async ({ method, amount, currency, phoneNumber }) => {
  console.log(`Processing ${method} payment of ${amount} ${currency} for ${phoneNumber || 'cardholder'}`);
  await new Promise(resolve => setTimeout(resolve, 1500));
  return {
    success: true,
    message: 'Payment successful!',
    confirmationMessage: `Thank you! Your payment of ${amount} ${currency} was received.`,
    transactionId: Math.random().toString(36).substr(2, 9)
  };
};
