import React, { useState } from 'react';
import { Shield, Mail, Lock, User, Phone, Eye, EyeOff, CheckCircle, Globe } from 'lucide-react';
import toast from 'react-hot-toast';
import ApiService from "../utils/api";


const Auth = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    country: '',
    password: '',
    confirmPassword: ''
  });
  const [showOTP, setShowOTP] = useState(false);
  const [showMFAPrompt, setShowMFAPrompt] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [tempEmail, setTempEmail] = useState('');

  // Comprehensive list of countries with currency codes and phone prefixes
  const countries = [
    { code: 'AF', name: 'Afghanistan', currency: 'AFN', prefix: '+93' },
    { code: 'AL', name: 'Albania', currency: 'ALL', prefix: '+355' },
    { code: 'DZ', name: 'Algeria', currency: 'DZD', prefix: '+213' },
    { code: 'AS', name: 'American Samoa', currency: 'USD', prefix: '+1684' },
    { code: 'AD', name: 'Andorra', currency: 'EUR', prefix: '+376' },
    { code: 'AO', name: 'Angola', currency: 'AOA', prefix: '+244' },
    { code: 'AI', name: 'Anguilla', currency: 'XCD', prefix: '+1264' },
    { code: 'AG', name: 'Antigua and Barbuda', currency: 'XCD', prefix: '+1268' },
    { code: 'AR', name: 'Argentina', currency: 'ARS', prefix: '+54' },
    { code: 'AM', name: 'Armenia', currency: 'AMD', prefix: '+374' },
    { code: 'AW', name: 'Aruba', currency: 'AWG', prefix: '+297' },
    { code: 'AU', name: 'Australia', currency: 'AUD', prefix: '+61' },
    { code: 'AT', name: 'Austria', currency: 'EUR', prefix: '+43' },
    { code: 'AZ', name: 'Azerbaijan', currency: 'AZN', prefix: '+994' },
    { code: 'BS', name: 'Bahamas', currency: 'BSD', prefix: '+1242' },
    { code: 'BH', name: 'Bahrain', currency: 'BHD', prefix: '+973' },
    { code: 'BD', name: 'Bangladesh', currency: 'BDT', prefix: '+880' },
    { code: 'BB', name: 'Barbados', currency: 'BBD', prefix: '+1246' },
    { code: 'BY', name: 'Belarus', currency: 'BYN', prefix: '+375' },
    { code: 'BE', name: 'Belgium', currency: 'EUR', prefix: '+32' },
    { code: 'BZ', name: 'Belize', currency: 'BZD', prefix: '+501' },
    { code: 'BJ', name: 'Benin', currency: 'XOF', prefix: '+229' },
    { code: 'BM', name: 'Bermuda', currency: 'BMD', prefix: '+1441' },
    { code: 'BT', name: 'Bhutan', currency: 'BTN', prefix: '+975' },
    { code: 'BO', name: 'Bolivia', currency: 'BOB', prefix: '+591' },
    { code: 'BA', name: 'Bosnia and Herzegovina', currency: 'BAM', prefix: '+387' },
    { code: 'BW', name: 'Botswana', currency: 'BWP', prefix: '+267' },
    { code: 'BR', name: 'Brazil', currency: 'BRL', prefix: '+55' },
    { code: 'BN', name: 'Brunei', currency: 'BND', prefix: '+673' },
    { code: 'BG', name: 'Bulgaria', currency: 'BGN', prefix: '+359' },
    { code: 'BF', name: 'Burkina Faso', currency: 'XOF', prefix: '+226' },
    { code: 'BI', name: 'Burundi', currency: 'BIF', prefix: '+257' },
    { code: 'CV', name: 'Cabo Verde', currency: 'CVE', prefix: '+238' },
    { code: 'KH', name: 'Cambodia', currency: 'KHR', prefix: '+855' },
    { code: 'CM', name: 'Cameroon', currency: 'XAF', prefix: '+237' },
    { code: 'CA', name: 'Canada', currency: 'CAD', prefix: '+1' },
    { code: 'KY', name: 'Cayman Islands', currency: 'KYD', prefix: '+1345' },
    { code: 'CF', name: 'Central African Republic', currency: 'XAF', prefix: '+236' },
    { code: 'TD', name: 'Chad', currency: 'XAF', prefix: '+235' },
    { code: 'CL', name: 'Chile', currency: 'CLP', prefix: '+56' },
    { code: 'CN', name: 'China', currency: 'CNY', prefix: '+86' },
    { code: 'CO', name: 'Colombia', currency: 'COP', prefix: '+57' },
    { code: 'KM', name: 'Comoros', currency: 'KMF', prefix: '+269' },
    { code: 'CG', name: 'Congo', currency: 'XAF', prefix: '+242' },
    { code: 'CD', name: 'Congo (DRC)', currency: 'CDF', prefix: '+243' },
    { code: 'CK', name: 'Cook Islands', currency: 'NZD', prefix: '+682' },
    { code: 'CR', name: 'Costa Rica', currency: 'CRC', prefix: '+506' },
    { code: 'CI', name: 'Côte d\'Ivoire', currency: 'XOF', prefix: '+225' },
    { code: 'HR', name: 'Croatia', currency: 'EUR', prefix: '+385' },
    { code: 'CU', name: 'Cuba', currency: 'CUP', prefix: '+53' },
    { code: 'CW', name: 'Curaçao', currency: 'ANG', prefix: '+599' },
    { code: 'CY', name: 'Cyprus', currency: 'EUR', prefix: '+357' },
    { code: 'CZ', name: 'Czech Republic', currency: 'CZK', prefix: '+420' },
    { code: 'DK', name: 'Denmark', currency: 'DKK', prefix: '+45' },
    { code: 'DJ', name: 'Djibouti', currency: 'DJF', prefix: '+253' },
    { code: 'DM', name: 'Dominica', currency: 'XCD', prefix: '+1767' },
    { code: 'DO', name: 'Dominican Republic', currency: 'DOP', prefix: '+1809' },
    { code: 'EC', name: 'Ecuador', currency: 'USD', prefix: '+593' },
    { code: 'EG', name: 'Egypt', currency: 'EGP', prefix: '+20' },
    { code: 'SV', name: 'El Salvador', currency: 'USD', prefix: '+503' },
    { code: 'GQ', name: 'Equatorial Guinea', currency: 'XAF', prefix: '+240' },
    { code: 'ER', name: 'Eritrea', currency: 'ERN', prefix: '+291' },
    { code: 'EE', name: 'Estonia', currency: 'EUR', prefix: '+372' },
    { code: 'SZ', name: 'Eswatini', currency: 'SZL', prefix: '+268' },
    { code: 'ET', name: 'Ethiopia', currency: 'ETB', prefix: '+251' },
    { code: 'FJ', name: 'Fiji', currency: 'FJD', prefix: '+679' },
    { code: 'FI', name: 'Finland', currency: 'EUR', prefix: '+358' },
    { code: 'FR', name: 'France', currency: 'EUR', prefix: '+33' },
    { code: 'GA', name: 'Gabon', currency: 'XAF', prefix: '+241' },
    { code: 'GM', name: 'Gambia', currency: 'GMD', prefix: '+220' },
    { code: 'GE', name: 'Georgia', currency: 'GEL', prefix: '+995' },
    { code: 'DE', name: 'Germany', currency: 'EUR', prefix: '+49' },
    { code: 'GH', name: 'Ghana', currency: 'GHS', prefix: '+233' },
    { code: 'GR', name: 'Greece', currency: 'EUR', prefix: '+30' },
    { code: 'GD', name: 'Grenada', currency: 'XCD', prefix: '+1473' },
    { code: 'GT', name: 'Guatemala', currency: 'GTQ', prefix: '+502' },
    { code: 'GN', name: 'Guinea', currency: 'GNF', prefix: '+224' },
    { code: 'GW', name: 'Guinea-Bissau', currency: 'XOF', prefix: '+245' },
    { code: 'GY', name: 'Guyana', currency: 'GYD', prefix: '+592' },
    { code: 'HT', name: 'Haiti', currency: 'HTG', prefix: '+509' },
    { code: 'HN', name: 'Honduras', currency: 'HNL', prefix: '+504' },
    { code: 'HK', name: 'Hong Kong', currency: 'HKD', prefix: '+852' },
    { code: 'HU', name: 'Hungary', currency: 'HUF', prefix: '+36' },
    { code: 'IS', name: 'Iceland', currency: 'ISK', prefix: '+354' },
    { code: 'IN', name: 'India', currency: 'INR', prefix: '+91' },
    { code: 'ID', name: 'Indonesia', currency: 'IDR', prefix: '+62' },
    { code: 'IR', name: 'Iran', currency: 'IRR', prefix: '+98' },
    { code: 'IQ', name: 'Iraq', currency: 'IQD', prefix: '+964' },
    { code: 'IE', name: 'Ireland', currency: 'EUR', prefix: '+353' },
    { code: 'IL', name: 'Israel', currency: 'ILS', prefix: '+972' },
    { code: 'IT', name: 'Italy', currency: 'EUR', prefix: '+39' },
    { code: 'JM', name: 'Jamaica', currency: 'JMD', prefix: '+1876' },
    { code: 'JP', name: 'Japan', currency: 'JPY', prefix: '+81' },
    { code: 'JO', name: 'Jordan', currency: 'JOD', prefix: '+962' },
    { code: 'KZ', name: 'Kazakhstan', currency: 'KZT', prefix: '+7' },
    { code: 'KE', name: 'Kenya', currency: 'KES', prefix: '+254' },
    { code: 'KI', name: 'Kiribati', currency: 'AUD', prefix: '+686' },
    { code: 'KP', name: 'North Korea', currency: 'KPW', prefix: '+850' },
    { code: 'KR', name: 'South Korea', currency: 'KRW', prefix: '+82' },
    { code: 'KW', name: 'Kuwait', currency: 'KWD', prefix: '+965' },
    { code: 'KG', name: 'Kyrgyzstan', currency: 'KGS', prefix: '+996' },
    { code: 'LA', name: 'Laos', currency: 'LAK', prefix: '+856' },
    { code: 'LV', name: 'Latvia', currency: 'EUR', prefix: '+371' },
    { code: 'LB', name: 'Lebanon', currency: 'LBP', prefix: '+961' },
    { code: 'LS', name: 'Lesotho', currency: 'LSL', prefix: '+266' },
    { code: 'LR', name: 'Liberia', currency: 'LRD', prefix: '+231' },
    { code: 'LY', name: 'Libya', currency: 'LYD', prefix: '+218' },
    { code: 'LI', name: 'Liechtenstein', currency: 'CHF', prefix: '+423' },
    { code: 'LT', name: 'Lithuania', currency: 'EUR', prefix: '+370' },
    { code: 'LU', name: 'Luxembourg', currency: 'EUR', prefix: '+352' },
    { code: 'MO', name: 'Macao', currency: 'MOP', prefix: '+853' },
    { code: 'MK', name: 'North Macedonia', currency: 'MKD', prefix: '+389' },
    { code: 'MG', name: 'Madagascar', currency: 'MGA', prefix: '+261' },
    { code: 'MW', name: 'Malawi', currency: 'MWK', prefix: '+265' },
    { code: 'MY', name: 'Malaysia', currency: 'MYR', prefix: '+60' },
    { code: 'MV', name: 'Maldives', currency: 'MVR', prefix: '+960' },
    { code: 'ML', name: 'Mali', currency: 'XOF', prefix: '+223' },
    { code: 'MT', name: 'Malta', currency: 'EUR', prefix: '+356' },
    { code: 'MH', name: 'Marshall Islands', currency: 'USD', prefix: '+692' },
    { code: 'MR', name: 'Mauritania', currency: 'MRU', prefix: '+222' },
    { code: 'MU', name: 'Mauritius', currency: 'MUR', prefix: '+230' },
    { code: 'MX', name: 'Mexico', currency: 'MXN', prefix: '+52' },
    { code: 'FM', name: 'Micronesia', currency: 'USD', prefix: '+691' },
    { code: 'MD', name: 'Moldova', currency: 'MDL', prefix: '+373' },
    { code: 'MC', name: 'Monaco', currency: 'EUR', prefix: '+377' },
    { code: 'MN', name: 'Mongolia', currency: 'MNT', prefix: '+976' },
    { code: 'ME', name: 'Montenegro', currency: 'EUR', prefix: '+382' },
    { code: 'MA', name: 'Morocco', currency: 'MAD', prefix: '+212' },
    { code: 'MZ', name: 'Mozambique', currency: 'MZN', prefix: '+258' },
    { code: 'MM', name: 'Myanmar', currency: 'MMK', prefix: '+95' },
    { code: 'NA', name: 'Namibia', currency: 'NAD', prefix: '+264' },
    { code: 'NR', name: 'Nauru', currency: 'AUD', prefix: '+674' },
    { code: 'NP', name: 'Nepal', currency: 'NPR', prefix: '+977' },
    { code: 'NL', name: 'Netherlands', currency: 'EUR', prefix: '+31' },
    { code: 'NZ', name: 'New Zealand', currency: 'NZD', prefix: '+64' },
    { code: 'NI', name: 'Nicaragua', currency: 'NIO', prefix: '+505' },
    { code: 'NE', name: 'Niger', currency: 'XOF', prefix: '+227' },
    { code: 'NG', name: 'Nigeria', currency: 'NGN', prefix: '+234' },
    { code: 'NO', name: 'Norway', currency: 'NOK', prefix: '+47' },
    { code: 'OM', name: 'Oman', currency: 'OMR', prefix: '+968' },
    { code: 'PK', name: 'Pakistan', currency: 'PKR', prefix: '+92' },
    { code: 'PW', name: 'Palau', currency: 'USD', prefix: '+680' },
    { code: 'PS', name: 'Palestine', currency: 'ILS', prefix: '+970' },
    { code: 'PA', name: 'Panama', currency: 'PAB', prefix: '+507' },
    { code: 'PG', name: 'Papua New Guinea', currency: 'PGK', prefix: '+675' },
    { code: 'PY', name: 'Paraguay', currency: 'PYG', prefix: '+595' },
    { code: 'PE', name: 'Peru', currency: 'PEN', prefix: '+51' },
    { code: 'PH', name: 'Philippines', currency: 'PHP', prefix: '+63' },
    { code: 'PL', name: 'Poland', currency: 'PLN', prefix: '+48' },
    { code: 'PT', name: 'Portugal', currency: 'EUR', prefix: '+351' },
    { code: 'QA', name: 'Qatar', currency: 'QAR', prefix: '+974' },
    { code: 'RO', name: 'Romania', currency: 'RON', prefix: '+40' },
    { code: 'RU', name: 'Russia', currency: 'RUB', prefix: '+7' },
    { code: 'RW', name: 'Rwanda', currency: 'RWF', prefix: '+250' },
    { code: 'KN', name: 'Saint Kitts and Nevis', currency: 'XCD', prefix: '+1869' },
    { code: 'LC', name: 'Saint Lucia', currency: 'XCD', prefix: '+1758' },
    { code: 'VC', name: 'Saint Vincent and the Grenadines', currency: 'XCD', prefix: '+1784' },
    { code: 'WS', name: 'Samoa', currency: 'WST', prefix: '+685' },
    { code: 'SM', name: 'San Marino', currency: 'EUR', prefix: '+378' },
    { code: 'ST', name: 'Sao Tome and Principe', currency: 'STN', prefix: '+239' },
    { code: 'SA', name: 'Saudi Arabia', currency: 'SAR', prefix: '+966' },
    { code: 'SN', name: 'Senegal', currency: 'XOF', prefix: '+221' },
    { code: 'RS', name: 'Serbia', currency: 'RSD', prefix: '+381' },
    { code: 'SC', name: 'Seychelles', currency: 'SCR', prefix: '+248' },
    { code: 'SL', name: 'Sierra Leone', currency: 'SLE', prefix: '+232' },
    { code: 'SG', name: 'Singapore', currency: 'SGD', prefix: '+65' },
    { code: 'SK', name: 'Slovakia', currency: 'EUR', prefix: '+421' },
    { code: 'SI', name: 'Slovenia', currency: 'EUR', prefix: '+386' },
    { code: 'SB', name: 'Solomon Islands', currency: 'SBD', prefix: '+677' },
    { code: 'SO', name: 'Somalia', currency: 'SOS', prefix: '+252' },
    { code: 'ZA', name: 'South Africa', currency: 'ZAR', prefix: '+27' },
    { code: 'SS', name: 'South Sudan', currency: 'SSP', prefix: '+211' },
    { code: 'ES', name: 'Spain', currency: 'EUR', prefix: '+34' },
    { code: 'LK', name: 'Sri Lanka', currency: 'LKR', prefix: '+94' },
    { code: 'SD', name: 'Sudan', currency: 'SDG', prefix: '+249' },
    { code: 'SR', name: 'Suriname', currency: 'SRD', prefix: '+597' },
    { code: 'SE', name: 'Sweden', currency: 'SEK', prefix: '+46' },
    { code: 'CH', name: 'Switzerland', currency: 'CHF', prefix: '+41' },
    { code: 'SY', name: 'Syria', currency: 'SYP', prefix: '+963' },
    { code: 'TW', name: 'Taiwan', currency: 'TWD', prefix: '+886' },
    { code: 'TJ', name: 'Tajikistan', currency: 'TJS', prefix: '+992' },
    { code: 'TZ', name: 'Tanzania', currency: 'TZS', prefix: '+255' },
    { code: 'TH', name: 'Thailand', currency: 'THB', prefix: '+66' },
    { code: 'TL', name: 'Timor-Leste', currency: 'USD', prefix: '+670' },
    { code: 'TG', name: 'Togo', currency: 'XOF', prefix: '+228' },
    { code: 'TO', name: 'Tonga', currency: 'TOP', prefix: '+676' },
    { code: 'TT', name: 'Trinidad and Tobago', currency: 'TTD', prefix: '+1868' },
    { code: 'TN', name: 'Tunisia', currency: 'TND', prefix: '+216' },
    { code: 'TR', name: 'Turkey', currency: 'TRY', prefix: '+90' },
    { code: 'TM', name: 'Turkmenistan', currency: 'TMT', prefix: '+993' },
    { code: 'TV', name: 'Tuvalu', currency: 'AUD', prefix: '+688' },
    { code: 'UG', name: 'Uganda', currency: 'UGX', prefix: '+256' },
    { code: 'UA', name: 'Ukraine', currency: 'UAH', prefix: '+380' },
    { code: 'AE', name: 'United Arab Emirates', currency: 'AED', prefix: '+971' },
    { code: 'GB', name: 'United Kingdom', currency: 'GBP', prefix: '+44' },
    { code: 'US', name: 'United States', currency: 'USD', prefix: '+1' },
    { code: 'UY', name: 'Uruguay', currency: 'UYU', prefix: '+598' },
    { code: 'UZ', name: 'Uzbekistan', currency: 'UZS', prefix: '+998' },
    { code: 'VU', name: 'Vanuatu', currency: 'VUV', prefix: '+678' },
    { code: 'VE', name: 'Venezuela', currency: 'VES', prefix: '+58' },
    { code: 'VN', name: 'Vietnam', currency: 'VND', prefix: '+84' },
    { code: 'YE', name: 'Yemen', currency: 'YER', prefix: '+967' },
    { code: 'ZM', name: 'Zambia', currency: 'ZMW', prefix: '+260' },
    { code: 'ZW', name: 'Zimbabwe', currency: 'ZWL', prefix: '+263' }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Client-side validation
      if (!isLogin && formData.password !== formData.confirmPassword) {
        toast.error('Passwords do not match');
        setIsLoading(false);
        return;
      }

      if (!isLogin && formData.password.length < 6) {
        toast.error('Password must be at least 6 characters');
        setIsLoading(false);
        return;
      }

      // Validate required fields
      if (!formData.email || !formData.password) {
        toast.error('Email and password are required');
        setIsLoading(false);
        return;
      }

      if (!isLogin && (!formData.name || !formData.phone || !formData.country)) {
        toast.error('All fields are required for registration');
        setIsLoading(false);
        return;
      }

      let response;

      if (showOTP) {
        // Verify Email
        response = await ApiService.verifyEmail(tempEmail, otpCode);
        toast.success('Email verified successfully!');
      } else if (showMFAPrompt) {
        // MFA Validation
        response = await ApiService.validateMfa(tempEmail, mfaCode, formData.password);
        toast.success('MFA verified successfully!');
      } else if (isLogin) {
        // Login
        try {
          response = await ApiService.login({
            email: formData.email,
            password: formData.password
          });

          if (response.requiresMFA) {
            setTempEmail(response.email || formData.email);
            setShowMFAPrompt(true);
            setIsLoading(false);
            return;
          }
        } catch (error) {
          if (error.requireVerification) {
            setTempEmail(error.email || formData.email);
            setShowOTP(true);
            toast.success('Verification required. Code sent to your email.');
            setIsLoading(false);
            return;
          }
          throw error;
        }
      } else {
        // Register - get country details
        const selectedCountry = countries.find(c => c.code === formData.country);

        if (!selectedCountry) {
          toast.error('Please select a valid country');
          setIsLoading(false);
          return;
        }

        response = await ApiService.register({
          name: formData.name,
          email: formData.email,
          password: formData.password,
          phone: formData.phone,
          country: formData.country,
          countryName: selectedCountry.name,
          phonePrefix: selectedCountry.prefix,
          currency: selectedCountry.currency
        });

        // Registration successful, switch to OTP mode
        if (response.message && response.message.includes('verify')) {
          setTempEmail(response.email || formData.email);
          setShowOTP(true);
          toast.success('Registration successful! Please check your email for the verification code.');
          setIsLoading(false);
          return;
        }
      }

      toast.success(isLogin ? 'Login successful!' : 'Account verified successfully!');
      onLogin(response);

    } catch (error) {
      console.error('Authentication error:', error);
      toast.error(error.message || 'Authentication failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handlePhoneChange = (e) => {
    let value = e.target.value;
    const selectedCountry = countries.find(c => c.code === formData.country);

    if (selectedCountry && !value.startsWith(selectedCountry.prefix)) {
      // Auto-add country prefix if not present
      if (value.startsWith('0')) {
        value = selectedCountry.prefix + value.substring(1);
      } else if (!value.startsWith('+')) {
        value = selectedCountry.prefix + value;
      }
    }

    setFormData({
      ...formData,
      phone: value
    });
  };

  const features = [
    'Real-time location sharing',
    'Smart home monitoring',
    'Emergency contact network',
    '24/7 safety alerts',
    'AI-powered risk assessment'
  ];

  const selectedCountry = countries.find(c => c.code === formData.country);

  return (
    <section className="min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 py-20 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative">
        {/* Left Side - Features */}
        <div className="hidden lg:block">
          <div className="text-center lg:text-left">
            <div className="flex items-center justify-center lg:justify-start mb-8">
              <Shield className="h-16 w-16 text-emerald-400 mr-4" />
              <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
                T Safety
              </h1>
            </div>

            <h2 className="text-3xl font-bold text-white mb-6">
              Your Personal Security Companion
            </h2>

            <p className="text-xl text-slate-300 mb-8 leading-relaxed">
              Join thousands of users who trust T Safety to keep them protected with cutting-edge security technology.
            </p>

            <div className="space-y-4">
              {features.map((feature, index) => (
                <div key={index} className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-emerald-400 mr-3 flex-shrink-0" />
                  <span className="text-slate-300">{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side - Auth Form */}
        <div className="w-full max-w-md mx-auto lg:mx-0">
          <div className="bg-slate-800/50 backdrop-blur-xl p-8 rounded-3xl border border-slate-700/50 shadow-2xl">
            <div className="text-center mb-8">
              <div className="lg:hidden mb-6">
                <Shield className="h-12 w-12 text-emerald-400 mx-auto mb-4" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-2">
                {isLogin ? 'Welcome Back' : 'Create Account'}
              </h2>
              <p className="text-slate-300">
                {isLogin ? 'Sign in to access your safety dashboard' : 'Join T Safety to protect yourself and loved ones'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {!showOTP ? (
                <>
                  {!isLogin && (
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-slate-300 mb-2">
                        Full Name
                      </label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                        <input
                          type="text"
                          id="name"
                          name="name"
                          value={formData.name}
                          onChange={handleInputChange}
                          className="w-full pl-12 pr-4 py-4 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200"
                          placeholder="Enter your full name"
                          required={!isLogin}
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-2">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        className="w-full pl-12 pr-4 py-4 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200"
                        placeholder="Enter your email"
                        required
                        disabled={isLogin ? false : false}
                      />
                    </div>
                  </div>

                  {!isLogin && (
                    <>
                      <div>
                        <label htmlFor="country" className="block text-sm font-medium text-slate-300 mb-2">
                          Country
                        </label>
                        <div className="relative">
                          <Globe className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400 z-10" />
                          <select
                            id="country"
                            name="country"
                            value={formData.country}
                            onChange={handleInputChange}
                            className="w-full pl-12 pr-4 py-4 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 appearance-none cursor-pointer"
                            required={!isLogin}
                          >
                            <option value="" className="bg-slate-700 text-slate-400">Select your country</option>
                            {countries.map((country) => (
                              <option
                                key={country.code}
                                value={country.code}
                                className="bg-slate-700 text-white"
                              >
                                {country.name} ({country.prefix}) - {country.currency}
                              </option>
                            ))}
                          </select>
                          <div className="absolute right-4 top-1/2 transform -translate-y-1/2 pointer-events-none">
                            <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="phone" className="block text-sm font-medium text-slate-300 mb-2">
                          Phone Number
                          {selectedCountry && (
                            <span className="text-emerald-400 text-xs ml-2">
                              ({selectedCountry.prefix})
                            </span>
                          )}
                        </label>
                        <div className="relative">
                          <Phone className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                          <input
                            type="tel"
                            id="phone"
                            name="phone"
                            value={formData.phone}
                            onChange={handlePhoneChange}
                            className="w-full pl-12 pr-4 py-4 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200"
                            placeholder={selectedCountry ? `${selectedCountry.prefix}712345678` : "Enter your phone number"}
                            required={!isLogin}
                          />
                        </div>
                        {selectedCountry && (
                          <p className="text-slate-400 text-xs mt-1">
                            Format: {selectedCountry.prefix}XXXXXXXXX
                          </p>
                        )}
                      </div>
                    </>
                  )}

                  <div>
                    <label htmlFor="password" className="block text-sm font-medium text-slate-300 mb-2">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        id="password"
                        name="password"
                        value={formData.password}
                        onChange={handleInputChange}
                        className="w-full pl-12 pr-12 py-4 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200"
                        placeholder="Enter your password"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-300"
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>

                  {!isLogin && (
                    <div>
                      <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-300 mb-2">
                        Confirm Password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          id="confirmPassword"
                          name="confirmPassword"
                          value={formData.confirmPassword}
                          onChange={handleInputChange}
                          className="w-full pl-12 pr-12 py-4 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200"
                          placeholder="Confirm your password"
                          required={!isLogin}
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-300"
                        >
                          {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div>
                  <div className="mb-6 text-center">
                    <p className="text-slate-300 mb-2">We sent a 6-digit code to</p>
                    <p className="text-white font-medium">{tempEmail}</p>
                  </div>
                  <label htmlFor="otp" className="block text-sm font-medium text-slate-300 mb-2">
                    Verification Code
                  </label>
                  <div className="relative">
                    <Shield className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                    <input
                      type="text"
                      id="otp"
                      name="otp"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="w-full pl-12 pr-4 py-4 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 tracking-widest text-center text-xl"
                      placeholder="000000"
                      maxLength="6"
                      required
                    />
                  </div>
                  <div className="text-center mt-4">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await ApiService.resendOtp(tempEmail);
                          toast.success('Verification code resent to your email');
                        } catch (e) {
                          toast.error('Failed to resend verification code');
                        }
                      }}
                      className="text-emerald-400 text-sm hover:underline"
                    >
                      Resend Code
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="group relative w-full bg-gradient-to-r from-emerald-500 via-emerald-600 to-cyan-500 hover:from-emerald-400 hover:via-emerald-500 hover:to-cyan-400 disabled:from-slate-500 disabled:to-slate-600 text-white py-4 px-4 rounded-xl font-bold transition-all duration-300 transform hover:scale-[1.02] active:scale-95 disabled:transform-none shadow-lg hover:shadow-emerald-500/40"
              >
                <div className="absolute inset-0 bg-white/10 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                {isLoading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                    <span>{isLogin ? 'Authenticating...' : 'Creating Account...'}</span>
                  </div>
                ) : showMFAPrompt ? (
                  <div>
                    <div className="mb-6 text-center">
                      <p className="text-slate-300 mb-2">Multi-Factor Authentication</p>
                      <p className="text-white font-medium">Enter your 6-digit authenticator code</p>
                    </div>
                    <label htmlFor="mfa" className="block text-sm font-medium text-slate-300 mb-2">
                      MFA Code
                    </label>
                    <div className="relative">
                      <Shield className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                      <input
                        type="text"
                        id="mfa"
                        name="mfa"
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value)}
                        className="w-full pl-12 pr-4 py-4 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 tracking-widest text-center text-xl"
                        placeholder="000 000"
                        maxLength="6"
                        required
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center">
                    <span>{showOTP ? 'Verify Email' : (showMFAPrompt ? 'Verify MFA' : (isLogin ? 'Sign In' : 'Get Started'))}</span>
                    {!showOTP && !showMFAPrompt && <Shield className="ml-2 h-4 w-4 transform group-hover:rotate-12 transition-transform" />}
                  </div>
                )}
              </button>
            </form>

            <div className="mt-8 text-center">
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="text-emerald-400 hover:text-emerald-300 text-sm font-medium transition-colors duration-200"
              >
                {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Auth;