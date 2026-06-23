import React, { useState } from 'react';
import { Mail, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function NewsletterAndTrust() {
  const { submitNewsletter } = useApp();
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const validateEmail = (emailStr: string) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(emailStr);
  };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Please enter an email address.');
      return;
    }

    if (!validateEmail(trimmedEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    
    setIsLoading(true);
    try {
      await submitNewsletter(trimmedEmail);
      setIsLoading(false);
      setIsSubscribed(true);
      setEmail('');
    } catch (error: any) {
      console.error(error);
      setIsLoading(false);
      setErrorMsg(error.message || 'An error occurred. Please try again.');
    }
  };

  return (
    <div className="bg-transparent select-none">
      
      {/* 1. Newsletter / Tiny Riders Club Block */}
      <section className="py-6 bg-transparent">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="relative overflow-hidden rounded-2xl bg-[#F6F5F2] px-6 py-10 md:px-12 md:py-12 border border-slate-100/80 shadow-sm">
            <div className="absolute top-0 right-0 w-36 h-36 bg-[#BFEC53]/10 rounded-full blur-2xl"></div>
            
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              {/* Left text column */}
              <div className="lg:col-span-6 flex items-start gap-4 text-left">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#8D9E7D] shadow-sm flex-shrink-0">
                  <Mail className="h-5.5 w-5.5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-extrabold text-slate-900 uppercase tracking-widest">
                    Join the Tiny Riders Club!
                  </h3>
                  <p className="font-sans text-xs text-slate-500 leading-normal mt-1">
                    Tips, stories, launches &amp; special offers — straight to your inbox.
                  </p>
                </div>
              </div>

              {/* Right forms column */}
              <div className="lg:col-span-6">
                {isSubscribed ? (
                  <div className="bg-emerald-50 rounded-lg p-3 px-5 flex items-center justify-between border border-emerald-100/60 shadow-inner">
                    <p className="font-sans text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                      <Check className="h-4.5 w-4.5 stroke-[2.5]" />
                      Success! You've joined the Club. Keep Riding !
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errorMsg) setErrorMsg('');
                        }}
                        placeholder="Enter your email"
                        className="w-full rounded border border-gray-200 bg-white px-4 py-3 text-xs focus:ring-1 focus:ring-slate-900 focus:outline-none placeholder-gray-400 font-sans"
                      />
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="rounded bg-[#BFEC53] px-7 py-3 text-xs font-bold uppercase tracking-widest text-[#111] transition-all hover:bg-[#a9d146] hover:shadow-md cursor-pointer disabled:opacity-75 h-full whitespace-nowrap"
                      >
                        {isLoading ? 'Joining...' : 'JOIN NOW'}
                      </button>
                    </form>
                    {errorMsg && (
                      <p className="text-xs text-rose-500 font-bold ml-1 text-left">
                        {errorMsg}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </section>

    </div>
  );
}
