import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import BalanzaLogo from './BalanzaLogo';
import { 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider
} from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

export default function AccountModal() {
  const { 
    isAccountOpen, 
    setAccountOpen, 
    user, 
    logOut, 
    orders, 
    isFetchingOrders,
    setAdminOpen
  } = useApp();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [notifyConsent, setNotifyConsent] = useState(true);
  const [errorText, setErrorText] = useState('');
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [orderFilter, setOrderFilter] = useState<'all' | 'active' | 'completed'>('all');

  const activeOrdersCount = orders ? orders.filter(o => {
    const s = String(o.status || 'placed').toLowerCase();
    return s !== 'delivered' && s !== 'completed';
  }).length : 0;

  const completedOrdersCount = orders ? orders.filter(o => {
    const s = String(o.status || 'placed').toLowerCase();
    return s === 'delivered' || s === 'completed';
  }).length : 0;

  const filteredOrders = orders ? orders.filter(o => {
    if (orderFilter === 'all') return true;
    const s = String(o.status || 'placed').toLowerCase();
    const isActive = s !== 'delivered' && s !== 'completed';
    if (orderFilter === 'active') return isActive;
    if (orderFilter === 'completed') return !isActive;
    return true;
  }) : [];

  const handleEmailSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!email || password.length < 6) return;
    setIsSubmitting(true);
    setErrorText('');
    setUnauthorizedDomain(null);
    try {
      let authUserCredential;
      if (isRegistering) {
        authUserCredential = await createUserWithEmailAndPassword(auth, email, password);
        // Create user document in Firestore on registration
        try {
          await setDoc(doc(db, 'users', authUserCredential.user.uid), {
            userId: authUserCredential.user.uid,
            email: email,
            notifyConsent: notifyConsent,
            createdAt: serverTimestamp()
          }, { merge: true });
        } catch (firestoreError) {
          console.warn("Could not write profile to Firestore:", firestoreError);
          handleFirestoreError(firestoreError, OperationType.WRITE, `users/${authUserCredential.user.uid}`);
        }
      } else {
        authUserCredential = await signInWithEmailAndPassword(auth, email, password);
      }

      setIsSubmitting(false);
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        setEmail('');
        setPassword('');
        setAccountOpen(false);
      }, 1500);
    } catch (err: any) {
      console.error('Email Authentication issue:', err);
      setIsSubmitting(false);
      
      let friendlyMessage = 'Authentication failed. Please verify credentials and try again.';
      if (err.code === 'auth/email-already-in-use') {
        friendlyMessage = 'This email address is already registered. Please sign in instead.';
      } else if (err.code === 'auth/invalid-email') {
        friendlyMessage = 'The entered email address is formatted incorrectly.';
      } else if (err.code === 'auth/weak-password') {
        friendlyMessage = 'The password must be at least 6 characters in length.';
      } else if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        friendlyMessage = 'Incorrect email or password. Please try again.';
      } else if (err.code === 'auth/user-not-found') {
        friendlyMessage = 'No registered club member account found with this email. Toggle to Sign Up!';
      } else if (err.code === 'auth/operation-not-allowed') {
        friendlyMessage = 'Email/Password sign-in is not enabled on your brand new Firebase console yet. Please enable "Email/Password" in your Firebase console under Authentication -> Sign-in method.';
      } else if (err.message) {
        friendlyMessage = err.message;
      }
      setErrorText(friendlyMessage);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    setErrorText('');
    setUnauthorizedDomain(null);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      if (result.user) {
        try {
          await setDoc(doc(db, 'users', result.user.uid), {
            userId: result.user.uid,
            email: result.user.email,
            displayName: result.user.displayName,
            createdAt: serverTimestamp()
          }, { merge: true });
        } catch (e) {
          console.warn("Could not save user profile to Firestore (might be normal if security rules restrict it):", e);
          handleFirestoreError(e, OperationType.WRITE, `users/${result.user.uid}`);
        }
        setIsSuccess(true);
        setTimeout(() => {
          setIsSuccess(false);
          setAccountOpen(false);
        }, 1500);
      }
    } catch (err: any) {
      console.error("Google sign in failure:", err);
      if (err.code === 'auth/unauthorized-domain' || (err.message && err.message.includes('auth/unauthorized-domain'))) {
        setUnauthorizedDomain(window.location.hostname);
        setErrorText("Google Sign-In failed because this domain is unauthorized in Firebase.");
      } else if (err.code === 'auth/popup-blocked') {
        setErrorText("Google popup was blocked by your browser. Please allow popups or try again.");
      } else if (err.code === 'auth/popup-closed-by-user') {
        setErrorText("Google sign-in popup was closed before completing.");
      } else {
        setErrorText(err.message || "Failed to sign in with Google.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAccountOpen) return null;

  const handleLogout = async () => {
    try {
      setIsSubmitting(true);
      await logOut();
      setIsSubmitting(false);
    } catch (err) {
      console.error(err);
      setIsSubmitting(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs select-none transition-all duration-300"
    >
      {/* Background shadow click */}
      <div 
        onClick={() => setAccountOpen(false)} 
        className="absolute inset-0 bg-transparent" 
      />

      {/* Main Container: Made more elegant, smaller, and compact to match user request */}
      <div 
        id="login-modal-box"
        className="relative w-full max-w-[700px] bg-white rounded-2xl overflow-hidden shadow-2xl flex flex-col md:flex-row min-h-[420px] max-h-[90vh] transition-all duration-500 scale-100 z-10"
      >
        
        {/* Left Side: Solid Branded Flat Lime-Green Segment to match image */}
        <div className="w-full md:w-[42%] bg-[#A7E22E] p-8 flex flex-col items-center justify-center text-center relative select-none min-h-[140px] md:min-h-0">
          <div className="flex flex-col items-center justify-center">
            {/* Balanza horizontal Logo (with fixed crisp height for proper scaling) */}
            <BalanzaLogo className="h-14 md:h-16 w-auto text-slate-950 font-black drop-shadow-xs" showIcon={true} />
          </div>
        </div>

        {/* Right Side: Gokwik-style Login Container */}
        <div className="w-full md:w-[58%] bg-white p-6 md:p-9 flex flex-col justify-between relative text-left min-h-[380px] md:min-h-0">
          
          {/* Close Modal Handle */}
          <button
            onClick={() => setAccountOpen(false)}
            className="absolute top-4 right-4 h-8 w-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100/80 transition-all cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>

          {isSuccess ? (
            /* Successful Login State Layout */
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8">
              <div className="h-14 w-14 bg-[#A7E22E]/15 rounded-full flex items-center justify-center text-[#5F6D50] mb-4 animate-bounce">
                <Check className="h-7 w-7 stroke-[3]" />
              </div>
              <h3 className="font-display text-base font-black text-slate-900 mb-1 uppercase tracking-wider">
                Welcome to Balanza!
              </h3>
              <p className="font-sans text-xs text-slate-500 max-w-xs leading-relaxed">
                Log in and authentication successful. Redirecting you to your balance bike club membership.
              </p>
            </div>
          ) : user ? (
            /* Connected Dashboard View with Real-time Order Stream */
            <div className="flex-1 flex flex-col justify-between py-2 overflow-y-auto max-h-[80vh] h-full animate-fade-in">
              <div>
                <div className="text-center md:text-left mb-6 flex justify-between items-center border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-display text-base font-extrabold text-slate-900 tracking-tight">
                      Rider Profile
                    </h3>
                    <p className="font-sans text-xs text-slate-500 mt-0.5">
                      Verified Rider: <span className="font-bold text-slate-800">{user.email || user.phoneNumber || 'Club Member'}</span>
                    </p>
                  </div>
                  <button
                    onClick={handleLogout}
                    disabled={isSubmitting}
                    className="bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                  >
                    {isSubmitting ? '...' : 'Sign Out'}
                  </button>
                </div>

                {errorText && (
                  <p className="text-xs text-rose-500 font-bold mb-4">{errorText}</p>
                )}

                <div className="space-y-4 pr-1">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <h4 className="font-display text-xs font-black tracking-widest text-[#5F6D50] uppercase shrink-0">
                      Your Orders Ledger ({orders.length})
                    </h4>

                    {orders.length > 0 && (
                      <div className="flex bg-slate-100 p-0.5 rounded-lg text-[9px] font-sans self-start sm:self-auto shrink-0 select-none">
                        <button
                          type="button"
                          onClick={() => setOrderFilter('all')}
                          className={`px-2 py-1 rounded-md font-bold uppercase transition-all cursor-pointer ${
                            orderFilter === 'all'
                              ? 'bg-white text-slate-900 shadow-3xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          All ({orders.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setOrderFilter('active')}
                          className={`px-2 py-1 rounded-md font-bold uppercase transition-all cursor-pointer ${
                            orderFilter === 'active'
                              ? 'bg-white text-slate-900 shadow-3xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          Active ({activeOrdersCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => setOrderFilter('completed')}
                          className={`px-2 py-1 rounded-md font-bold uppercase transition-all cursor-pointer ${
                            orderFilter === 'completed'
                              ? 'bg-white text-slate-900 shadow-3xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          Completed ({completedOrdersCount})
                        </button>
                      </div>
                    )}
                  </div>

                  {isFetchingOrders ? (
                    <div className="flex flex-col items-center justify-center py-10 animate-pulse">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#A7E22E] border-t-transparent mb-2" />
                      <p className="font-sans text-[11px] text-slate-400">Fetching order ledger...</p>
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="bg-slate-50/70 rounded-xl p-6 text-center border border-dashed border-slate-200">
                      <p className="font-sans text-xs text-slate-500 font-medium">No order receipts discovered yet.</p>
                      <p className="font-sans text-[10px] text-slate-400 mt-0.5">Once you checkout, your items will list here in real-time!</p>
                    </div>
                  ) : filteredOrders.length === 0 ? (
                    <div className="bg-slate-50/70 rounded-xl p-8 text-center border border-dashed border-slate-200 animate-fade-in">
                      <p className="font-sans text-xs text-slate-500 font-extrabold capitalize">No {orderFilter} orders discovered.</p>
                      <p className="font-sans text-[10px] text-slate-400 mt-1">There are no orders matching this filter condition.</p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[195px] overflow-y-auto pr-1 animate-fade-in">
                      {filteredOrders.map((order) => (
                        <div key={order.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs shadow-3xs hover:border-slate-200 transition-all">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <span className="font-mono text-[9px] text-slate-400 block font-semibold">ID: {order.orderId || order.id}</span>
                              <span className="font-sans text-[9px] text-slate-550 block">
                                {order.createdAt?.seconds 
                                  ? new Date(order.createdAt.seconds * 1000).toLocaleDateString('en-IN', {
                                      day: 'numeric', month: 'short', year: 'numeric'
                                    })
                                  : 'Processing...'
                                }
                              </span>
                            </div>
                            <span className="bg-[#A7E22E]/15 text-slate-800 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider">
                              {order.status || 'placed'}
                            </span>
                          </div>

                          <div className="space-y-1.5 border-t border-slate-150 pt-2 mb-2">
                            {order.items?.map((item: any, idx: number) => (
                              <div key={idx} className="flex justify-between text-slate-600 font-medium text-[10px]">
                                <span className="truncate max-w-[180px]">{item.productName} ({item.selectedColor?.name}) x{item.quantity}</span>
                                <span className="font-mono text-slate-800 flex-shrink-0">₹{item.price * item.quantity}</span>
                              </div>
                            ))}
                          </div>

                          <div className="flex justify-between items-baseline pt-1 border-t border-dashed border-slate-200">
                            <span className="font-bold text-slate-700 text-[10px]">Paid Amount</span>
                            <span className="font-mono font-extrabold text-[#5F6D50] text-xs">₹{order.finalTotal}</span>
                          </div>

                          {order.paymentMethod && (
                            <div className="mt-2 p-1.5 bg-slate-100/50 border border-slate-150 rounded text-[9px] text-slate-650 font-mono space-y-0.5 text-left">
                              <div className="flex justify-between">
                                <span>Method:</span>
                                <span className="font-sans font-bold capitalize text-slate-850">{order.paymentMethod}</span>
                              </div>
                              {order.transactionId && (
                                <div className="flex justify-between">
                                  <span>Txn ID:</span>
                                  <span className="font-semibold text-slate-800 truncate max-w-[125px]">{order.transactionId}</span>
                                </div>
                              )}
                              {order.detailsSummary && (
                                <div className="flex justify-between">
                                  <span>Summary:</span>
                                  <span className="font-sans text-slate-750 truncate max-w-[125px]">{order.detailsSummary}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="text-center select-text pt-4">
                <p className="text-[10px] text-slate-400 font-semibold leading-relaxed">
                  Tiny Riders Club Member • Secure Firestore Ledger
                </p>
              </div>
            </div>
          ) : (
            /* Main Enter Auth Section (Email Form & Google Sign In) */
            <div className="flex-1 flex flex-col justify-center py-1">
              <div>
                {/* Header Section: Elegantly designed matching the uploaded visual mockup */}
                <div className="text-center mb-6">
                  <h3 className="font-sans text-2xl md:text-[27px] font-extrabold text-[#0D1321] tracking-wider uppercase leading-none">
                    {isRegistering ? "Welcome to\u00A0Balanza" : "WELCOME BACK"}
                  </h3>
                  <p className="font-sans text-xs text-slate-500 mt-2 font-medium">
                    {isRegistering ? "Join the Balanza Riders" : "Sign in to your account"}
                  </p>
                </div>

                {errorText && (
                  <p className="text-xs text-rose-500 font-bold mb-4 text-center animate-pulse leading-snug">
                    {errorText}
                  </p>
                )}

                {/* Form: Direct clean inputs with standard placeholders & spacing matching the screenshot */}
                <form onSubmit={handleEmailSubmit} className="space-y-4">
                  <div>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email Address"
                      className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:border-slate-900 focus:ring-1 focus:ring-slate-900 focus:outline-none text-sm transition-colors text-slate-800 placeholder-slate-405 font-medium shadow-3xs"
                    />
                  </div>

                  <div>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Password"
                      className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl focus:border-slate-900 focus:ring-1 focus:ring-slate-900 focus:outline-none text-sm transition-colors text-slate-800 placeholder-slate-405 font-medium shadow-3xs"
                    />
                  </div>

                  {/* Toggle offers option option in registration mode */}
                  {isRegistering && (
                    <div className="flex items-center gap-2 py-0.5 text-[11px] font-semibold text-slate-500 select-none">
                      <input
                        type="checkbox"
                        id="consent-offers-email"
                        checked={notifyConsent}
                        onChange={(e) => setNotifyConsent(e.target.checked)}
                        className="rounded text-slate-900 focus:ring-slate-800 h-3.5 w-3.5 accent-slate-900 cursor-pointer"
                      />
                      <label htmlFor="consent-offers-email" className="leading-none cursor-pointer">
                        Receive updates &amp; offers
                      </label>
                    </div>
                  )}

                  {/* LOGIN Button: Bold, big, dark navy/charcoal styling exactly matching the screenshot */}
                  <button
                    type="submit"
                    disabled={!email || password.length < 6 || isSubmitting}
                    className={`w-full text-center rounded-xl py-3 text-xs font-black uppercase tracking-widest transition-all cursor-pointer ${
                      email && password.length >= 6 && !isSubmitting
                        ? 'bg-[#0E131F] hover:bg-slate-800 text-white shadow-sm hover:shadow active:scale-[0.98]'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {isSubmitting ? 'Authenticating...' : isRegistering ? 'Sign Up' : 'LOGIN'}
                  </button>
                </form>

                {/* Divider exactly as in the mock image */}
                <div className="relative my-4 flex items-center justify-center select-none">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200" />
                  </div>
                  <span className="relative bg-white px-3 text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                    or
                  </span>
                </div>

                {/* Continue with Google button as in the mock image */}
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2.5 rounded-xl border border-slate-300 hover:border-slate-400 bg-white py-2.5 px-4 text-xs font-bold text-slate-700 hover:text-slate-950 hover:bg-slate-50 transition-all cursor-pointer shadow-3xs"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" width="24" height="24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span className="font-sans font-semibold text-[13px] text-slate-700">Continue with Google</span>
                </button>

                {unauthorizedDomain && (
                  <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl font-sans text-[11px] text-slate-700 space-y-2 max-h-[190px] overflow-y-auto shadow-2xs">
                    <p className="font-extrabold text-[10px] text-amber-800 uppercase tracking-wider flex items-center gap-1.5 select-none font-sans">
                      <span>🛠️</span> Authorize Domain in Firebase
                    </p>
                    <p className="leading-relaxed text-slate-600">
                      Firebase Authentication restricts Google Popups to authorized domains. To enable this, add this domain to the authorized list in the Firebase console:
                    </p>
                    <div className="flex items-center justify-between gap-1 bg-white border border-slate-200 rounded-lg p-2 font-mono text-[10px] text-slate-800 select-all font-semibold">
                      <span className="truncate">{unauthorizedDomain}</span>
                      <button 
                        type="button" 
                        onClick={() => {
                          navigator.clipboard.writeText(unauthorizedDomain);
                        }}
                        className="bg-slate-100 px-2 py-0.5 rounded text-[9px] hover:bg-slate-200 select-none text-slate-600 font-sans font-bold cursor-pointer transition-colors"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Toggle Account Action: Don't have an account? Sign Up option */}
              <div className="mt-5 text-center text-xs text-slate-500 font-medium select-none font-sans">
                {isRegistering ? (
                  <>
                    <span>Already have an account? </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsRegistering(false);
                        setErrorText('');
                      }}
                      className="text-slate-600 hover:text-slate-900 font-extrabold underline cursor-pointer"
                    >
                      Sign In
                    </button>
                  </>
                ) : (
                  <>
                    <span>Don't have an account? </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsRegistering(true);
                        setErrorText('');
                      }}
                      className="text-slate-600 hover:text-slate-900 font-extrabold underline cursor-pointer"
                    >
                      Sign Up
                    </button>
                  </>
                )}
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
}
