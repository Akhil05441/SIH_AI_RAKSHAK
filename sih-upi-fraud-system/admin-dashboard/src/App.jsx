import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, AlertTriangle, XCircle, CheckCircle, Lock, 
  ArrowRight, Smartphone, User, DollarSign, Send, RefreshCw, 
  LogOut, ShieldAlert, KeyRound, Check, HelpCircle
} from 'lucide-react';
import { checkHealth, predictTransaction } from './api/client';

export default function App() {
  // --- APP STATE ---
  // Step 1: 'auth-phone' | Step 2: 'auth-otp' | Step 3: 'wallet'
  const [appStep, setAppStep] = useState('auth-phone'); 
  
  // User & Auth Data
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [userProfile, setUserProfile] = useState(null);
  const [walletBalance, setWalletBalance] = useState(84500.00);

  // Transfer Form Data
  const [receiverUpi, setReceiverUpi] = useState('');
  const [amount, setAmount] = useState('');
  const [isNewDevice, setIsNewDevice] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // AI Security Response State
  const [aiDecision, setAiDecision] = useState(null); // The response from port 8000
  const [securityOtp, setSecurityOtp] = useState('');
  const [transactionHistory, setTransactionHistory] = useState([
    { id: 'TXN_882190', receiver: 'swiggy.instamart@hdfc', amount: 450, status: 'SUCCESS', time: '10 mins ago' },
    { id: 'TXN_882185', receiver: 'uber.india@axis', amount: 320, status: 'SUCCESS', time: 'Yesterday' }
  ]);

  const [serverOnline, setServerOnline] = useState(false);

  // Check if Python FastAPI server is running on Port 8000
  useEffect(() => {
    const verifyServer = async () => {
      const health = await checkHealth();
      setServerOnline(health.status === 'online');
    };
    verifyServer();
    const interval = setInterval(verifyServer, 5000);
    return () => clearInterval(interval);
  }, []);

  // --- STEP 1: SEND LOGIN OTP ---
  const handleSendOtp = (e) => {
    e.preventDefault();
    if (phoneNumber.length < 10) return alert("Please enter a valid 10-digit mobile number");
    setAppStep('auth-otp');
  };

  // --- STEP 2: VERIFY OTP & LOGIN ---
  const handleVerifyOtp = (e) => {
    e.preventDefault();
    if (otpInput !== '1234' && otpInput.length !== 4) {
      return alert("For demo purposes, please enter OTP: 1234");
    }
    setUserProfile({
      name: "Rahul Verma",
      phone: `+91 ${phoneNumber}`,
      upiId: `rahul.${phoneNumber.slice(-4)}@okaxis`,
      deviceHash: isNewDevice ? "DEV_UNVERIFIED_9921" : "DEV_TRUSTED_8829"
    });
    setAppStep('wallet');
  };

  // --- STEP 3: INITIATE UPI TRANSFER (CALLS AI MODEL) ---
  const handleInitiatePayment = async (e) => {
    e.preventDefault();
    const transferAmount = parseFloat(amount);
    if (!receiverUpi || !transferAmount || transferAmount <= 0) return alert("Enter valid receiver and amount");
    if (transferAmount > walletBalance) return alert("Insufficient wallet balance!");

    setIsProcessing(true);
    setAiDecision(null);

    // Build payload matching your Python backend (schemas.py)
    const payload = {
      transaction_id: `TXN_${Math.floor(100000 + Math.random() * 900000)}`,
      sender_upi: userProfile.upiId,
      receiver_upi: receiverUpi.includes('@') ? receiverUpi : `${receiverUpi}@ybl`,
      amount: transferAmount,
      timestamp: new Date().toISOString(),
      device_id: userProfile.deviceHash,
      is_new_device: isNewDevice
    };

    try {
      // 🧠 CALL PYTHON AI ON PORT 8000
      const result = await predictTransaction(payload);
      
      // Store AI decision to trigger UI reaction
      setAiDecision({ ...payload, ...result });

      // If AI says ALLOW (<30% risk), complete payment immediately!
      if (result.action === 'ALLOW') {
        completeSuccessfulPayment(payload.transaction_id, payload.receiver_upi, transferAmount);
      }
      // If STEP_UP_REVIEW or BLOCK, the UI modal will pop up automatically!
    } catch (error) {
      alert("AI Server Offline! Please make sure your Python terminal is running: uvicorn app.main:app --reload --port 8000");
    } finally {
      setIsProcessing(false);
    }
  };

  // Helper: Complete Payment
  const completeSuccessfulPayment = (txnId, receiver, amt) => {
    setWalletBalance(prev => prev - amt);
    setTransactionHistory(prev => [
      { id: txnId, receiver, amount: amt, status: 'SUCCESS', time: 'Just now' },
      ...prev
    ]);
    setAmount('');
    setReceiverUpi('');
  };

  // Handle Step-Up Security OTP Challenge Verification
  const handleVerifyStepUpOtp = (e) => {
    e.preventDefault();
    if (securityOtp !== '8888') return alert("Enter emergency verification OTP: 8888");
    
    completeSuccessfulPayment(aiDecision.transaction_id, aiDecision.receiver_upi, aiDecision.amount);
    setAiDecision(null);
    setSecurityOtp('');
    alert("Identity Verified! Payment released safely.");
  };

  return (
    <div className="min-h-screen bg-[#0A0E17] text-slate-100 font-sans flex flex-col justify-between selection:bg-blue-600">
      
      {/* --- TOP COMMERCIAL NAVBAR --- */}
      <header className="border-b border-slate-800 bg-[#0F1523]/90 backdrop-blur sticky top-0 z-40 px-6 py-4 flex justify-between items-center shadow-lg">
        <div className="flex items-center space-x-3">
          <div className="bg-gradient-to-tr from-blue-600 to-indigo-600 p-2.5 rounded-xl shadow-lg shadow-blue-500/20">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-200 to-blue-400 bg-clip-text text-transparent">
              PaySafe UPI
            </span>
            <span className="block text-[10px] text-blue-400 font-mono tracking-widest uppercase font-semibold">
              Protected by Rakshak-AI
            </span>
          </div>
        </div>

        {/* Server Status Indicator */}
        <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full text-xs font-mono">
          <span className={`w-2 h-2 rounded-full ${serverOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
          <span className="text-slate-400 hidden sm:inline">AI Security Shield:</span>
          <span className={serverOnline ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
            {serverOnline ? 'ACTIVE' : 'OFFLINE'}
          </span>
        </div>

        {/* User Profile / Logout */}
        {userProfile && (
          <div className="flex items-center space-x-3 border-l border-slate-800 pl-4">
            <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 font-bold text-xs">
              RV
            </div>
            <div className="hidden md:block text-right">
              <p className="text-xs font-bold leading-none">{userProfile.name}</p>
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">{userProfile.upiId}</p>
            </div>
            <button 
              onClick={() => { setUserProfile(null); setAppStep('auth-phone'); }}
              className="p-1.5 text-slate-400 hover:text-rose-400 transition"
              title="Log Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </header>

      {/* --- MAIN CONTENT AREA --- */}
      <main className="flex-1 flex items-center justify-center p-4 md:p-6 max-w-5xl mx-auto w-full">
        
        {/* =========================================================
            STEP 1: PHONE NUMBER REGISTRATION / LOGIN
           ========================================================= */}
        {appStep === 'auth-phone' && (
          <div className="bg-[#0F1523] border border-slate-800 rounded-2xl max-w-md w-full p-8 shadow-2xl text-center animate-fade-in">
            <div className="w-14 h-14 bg-blue-500/10 border border-blue-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 text-blue-400 shadow-inner">
              <Smartphone className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">Welcome to PaySafe</h2>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              India's first commercial UPI portal with built-in sub-50ms AI fraud interceptor.
            </p>

            <form onSubmit={handleSendOtp} className="mt-8 space-y-4 text-left">
              <div>
                <label className="text-xs font-semibold uppercase text-slate-400 block mb-1.5 font-mono">
                  Enter Mobile Number
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-4 text-sm font-bold text-slate-400 font-mono">+91</span>
                  <input 
                    type="tel" 
                    required
                    maxLength="10"
                    placeholder="98765 43210"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-[#0A0E17] border border-slate-800 rounded-xl pl-12 pr-4 py-3 text-base font-mono text-white focus:outline-none focus:border-blue-500 transition shadow-inner"
                  />
                </div>
              </div>

              {/* Hackathon Demo Feature: Simulate New Device */}
              <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between">
                <div className="text-left">
                  <span className="text-xs font-semibold text-slate-300 block">Simulate Unrecognized Device</span>
                  <span className="text-[10px] text-slate-500">Triggers AI anomaly scoring during payment</span>
                </div>
                <input 
                  type="checkbox" 
                  checked={isNewDevice}
                  onChange={(e) => setIsNewDevice(e.target.checked)}
                  className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                />
              </div>

              <button 
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-blue-600/25 flex items-center justify-center space-x-2 mt-4"
              >
                <span>Get Verification OTP</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* =========================================================
            STEP 2: OTP VERIFICATION SCREEN
           ========================================================= */}
        {appStep === 'auth-otp' && (
          <div className="bg-[#0F1523] border border-slate-800 rounded-2xl max-w-md w-full p-8 shadow-2xl text-center animate-fade-in">
            <div className="w-14 h-14 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 text-indigo-400">
              <KeyRound className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-bold text-white">Verify Your Mobile</h2>
            <p className="text-xs text-slate-400 mt-1">
              We sent a 4-digit security code to <span className="text-blue-400 font-mono font-bold">+91 {phoneNumber}</span>
            </p>

            <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
              <div>
                <input 
                  type="text" 
                  required
                  maxLength="4"
                  placeholder="• • • •"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  className="w-full bg-[#0A0E17] border border-slate-800 rounded-xl px-4 py-3.5 text-center text-2xl font-mono tracking-[0.5em] text-white focus:outline-none focus:border-blue-500 transition shadow-inner"
                />
                <span className="text-[11px] text-emerald-400 font-mono block mt-2">
                  💡 Demo Hint: Enter OTP <b>1234</b> to log in
                </span>
              </div>

              <button 
                type="submit"
                className="w-full py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-blue-600/25 mt-2"
              >
                Verify & Open UPI Wallet
              </button>
            </form>

            <button 
              onClick={() => setAppStep('auth-phone')} 
              className="mt-6 text-xs text-slate-500 hover:text-slate-300 transition block mx-auto"
            >
              ← Change mobile number
            </button>
          </div>
        )}

        {/* =========================================================
            STEP 3: USER PAYMENT DASHBOARD & TRANSFER HUB
           ========================================================= */}
        {appStep === 'wallet' && userProfile && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 w-full items-start animate-fade-in">
            
            {/* LEFT COLUMN: SEND MONEY FORM (7 Columns) */}
            <div className="md:col-span-7 bg-[#0F1523] border border-slate-800 rounded-2xl p-6 md:p-8 shadow-xl">
              
              {/* Wallet Balance Card */}
              <div className="bg-gradient-to-br from-blue-900/40 via-indigo-900/20 to-[#0A0E17] border border-blue-500/30 rounded-2xl p-6 mb-8 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />
                <span className="text-xs font-mono uppercase tracking-wider text-blue-300 block">Available UPI Balance</span>
                <div className="text-3xl md:text-4xl font-black text-white mt-1 font-mono">
                  ₹{walletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
                <div className="mt-4 pt-4 border-t border-blue-500/20 flex justify-between items-center text-xs text-slate-400 font-mono">
                  <span>Linked: HDFC Bank (**** 4910)</span>
                  <span className="text-emerald-400 flex items-center gap-1"><Check className="w-3.5 h-3.5"/> Active</span>
                </div>
              </div>

              {/* Transfer Form */}
              <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                <Send className="w-4 h-4 text-blue-400" />
                <span>Send Money via UPI</span>
              </h3>

              <form onSubmit={handleInitiatePayment} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold uppercase text-slate-400 block mb-1.5 font-mono">
                    Receiver UPI ID / Phone Number
                  </label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. merchant@ybl or 9876543210@okaxis"
                    value={receiverUpi}
                    onChange={(e) => setReceiverUpi(e.target.value)}
                    className="w-full bg-[#0A0E17] border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-blue-500 transition font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold uppercase text-slate-400 block mb-1.5 font-mono">
                    Amount (₹)
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-4 text-lg font-bold text-slate-400 font-mono">₹</span>
                    <input 
                      type="number" 
                      required
                      min="1"
                      placeholder="0.00"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full bg-[#0A0E17] border border-slate-800 rounded-xl pl-10 pr-4 py-3 text-lg font-bold font-mono text-white focus:outline-none focus:border-blue-500 transition"
                    />
                  </div>
                </div>

                {/* Quick Demo Scenario Helpers for Hackathon Presentation */}
                <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800/80 space-y-2">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase font-mono block">
                    ⚡ Quick Test Scenarios for SIH Judges:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button 
                      type="button"
                      onClick={() => { setReceiverUpi('swiggy@hdfc'); setAmount('450'); setIsNewDevice(false); }}
                      className="px-2.5 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs font-medium transition"
                    >
                      Safe Pay (₹450)
                    </button>
                    <button 
                      type="button"
                      onClick={() => { setReceiverUpi('unknown_merchant@icici'); setAmount('12000'); setIsNewDevice(true); }}
                      className="px-2.5 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-lg text-xs font-medium transition"
                    >
                      Step-Up Review (₹12,000)
                    </button>
                    <button 
                      type="button"
                      onClick={() => { setReceiverUpi('scam_syndicate@ybl'); setAmount('65000'); setIsNewDevice(true); }}
                      className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-lg text-xs font-medium transition"
                    >
                      Mule Block (₹65,000)
                    </button>
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={isProcessing}
                  className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white font-extrabold rounded-xl text-base transition shadow-xl shadow-blue-600/30 flex items-center justify-center space-x-2 mt-4"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>Rakshak-AI Scanning Transfer (18ms)...</span>
                    </>
                  ) : (
                    <>
                      <span>Proceed to Pay ₹{amount || '0'}</span>
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* RIGHT COLUMN: RECENT TRANSACTIONS & AI LOG (5 Columns) */}
            <div className="md:col-span-5 space-y-6">
              
              <div className="bg-[#0F1523] border border-slate-800 rounded-2xl p-6 shadow-xl">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono mb-4 flex items-center justify-between">
                  <span>Recent Transactions</span>
                  <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">AI Protected</span>
                </h3>

                <div className="space-y-3">
                  {transactionHistory.map((t, idx) => (
                    <div key={idx} className="bg-[#0A0E17] p-3.5 rounded-xl border border-slate-800/80 flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center text-blue-400 font-bold text-xs">
                          {t.receiver.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-200">{t.receiver.split('@')[0]}</p>
                          <p className="text-[10px] text-slate-500 font-mono">{t.time}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-bold text-white font-mono">-₹{t.amount}</span>
                        <span className="block text-[9px] text-emerald-400 font-mono">SUCCESS</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Security Trust Banner */}
              <div className="bg-gradient-to-r from-blue-950/30 to-indigo-950/30 border border-blue-500/20 rounded-2xl p-5 text-center">
                <ShieldCheck className="w-8 h-8 text-blue-400 mx-auto mb-2" />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">Zero Fraud Guarantee</h4>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Every transaction is analyzed across 40+ behavioral parameters in under 50 milliseconds before reaching bank clearing nodes.
                </p>
              </div>

            </div>

          </div>
        )}

      </main>

      {/* =========================================================
          MODAL: AI SECURITY INTERVENTIONS (THE HACKATHON MAGIC!)
          This pops up automatically when AI flags Medium or High risk!
         ========================================================= */}
      {aiDecision && aiDecision.action !== 'ALLOW' && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          
          {/* CASE A: MEDIUM RISK -> DEMAND STEP-UP OTP CHALLENGE */}
          {aiDecision.action === 'STEP_UP_REVIEW' && (
            <div className="bg-[#0F1523] border-2 border-amber-500/50 rounded-2xl max-w-md w-full p-7 shadow-2xl relative text-center">
              <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/30 rounded-full flex items-center justify-center mx-auto mb-4 text-amber-400 animate-pulse">
                <AlertTriangle className="w-8 h-8" />
              </div>

              <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono px-2.5 py-1 rounded-full uppercase font-bold tracking-widest">
                AI Risk Score: {aiDecision.risk_score}% (Medium Risk)
              </span>

              <h3 className="text-xl font-bold text-white mt-4">Security Verification Required</h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Rakshak-AI detected an unusual pattern in this transfer. To protect your funds, please complete Step-Up Verification.
              </p>

              {/* Explainable AI Reasons shown to user */}
              <div className="bg-[#0A0E17] p-3.5 rounded-xl border border-slate-800 text-left my-5 space-y-1.5">
                <span className="text-[10px] font-mono text-slate-500 uppercase block mb-1">Why was this flagged?</span>
                {aiDecision.explanation.map((reason, i) => (
                  <p key={i} className="text-xs text-amber-400/90 font-sans flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                    <span>{reason}</span>
                  </p>
                ))}
              </div>

              <form onSubmit={handleVerifyStepUpOtp} className="space-y-4">
                <div>
                  <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5">
                    Enter Emergency OTP sent to phone
                  </label>
                  <input 
                    type="text" 
                    required
                    maxLength="4"
                    placeholder="• • • •"
                    value={securityOtp}
                    onChange={(e) => setSecurityOtp(e.target.value)}
                    className="w-full bg-[#0A0E17] border border-amber-500/40 rounded-xl px-4 py-3 text-center text-xl font-mono tracking-[0.4em] text-white focus:outline-none focus:border-amber-400 transition"
                  />
                  <span className="text-[11px] text-emerald-400 font-mono block mt-1.5">
                    💡 Demo Hint: Enter OTP <b>8888</b> to approve
                  </span>
                </div>

                <div className="flex space-x-3 mt-4">
                  <button 
                    type="button"
                    onClick={() => setAiDecision(null)}
                    className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold rounded-xl text-xs transition"
                  >
                    Cancel Transfer
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-3 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs transition shadow-lg shadow-amber-600/30"
                  >
                    Verify & Send Money
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* CASE B: HIGH RISK -> INSTANT RED SHIELD BLOCK */}
          {aiDecision.action === 'BLOCK_TRANSACTION' && (
            <div className="bg-[#0F1523] border-2 border-rose-500/60 rounded-2xl max-w-md w-full p-7 shadow-2xl relative text-center">
              <div className="w-16 h-16 bg-rose-500/10 border border-rose-500/30 rounded-full flex items-center justify-center mx-auto mb-4 text-rose-500">
                <XCircle className="w-10 h-10" />
              </div>

              <span className="bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-mono px-2.5 py-1 rounded-full uppercase font-bold tracking-widest">
                AI Risk Score: {aiDecision.risk_score}% (Critical Fraud)
              </span>

              <h3 className="text-2xl font-black text-white mt-4">Transfer Blocked by AI</h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                We stopped this transfer of <b className="text-rose-400 font-mono">₹{aiDecision.amount.toLocaleString()}</b> because our AI identified the receiver as a suspicious money laundering node or scam syndicate.
              </p>

              {/* Explainable AI Attribution */}
              <div className="bg-[#0A0E17] p-4 rounded-xl border border-rose-500/30 text-left my-5 space-y-2">
                <span className="text-[10px] font-mono text-rose-400 uppercase font-bold block mb-1 flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5"/> RBI Regulatory Attribution Log:
                </span>
                {aiDecision.explanation.map((reason, i) => (
                  <p key={i} className="text-xs text-slate-200 font-sans flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                    <span>{reason}</span>
                  </p>
                ))}
              </div>

              <div className="bg-rose-950/30 p-3 rounded-xl border border-rose-900/50 text-[11px] text-rose-300 mb-6 font-mono">
                🛡️ Your money is 100% safe in your HDFC account. No funds were deducted.
              </div>

              <button 
                onClick={() => { setAiDecision(null); setAmount(''); setReceiverUpi(''); }}
                className="w-full py-3.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-sm transition shadow-lg shadow-rose-600/30 uppercase tracking-wider"
              >
                Return to Safe Wallet
              </button>
            </div>
          )}

        </div>
      )}

      {/* --- FOOTER --- */}
      <footer className="border-t border-slate-800/80 py-4 text-center text-[11px] text-slate-500 font-mono">
        PaySafe Commercial Portal • Powered by Rakshak-AI Sub-50ms XGBoost Engine • SIH 2026 Presentation
      </footer>

    </div>
  );
}