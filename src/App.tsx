/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Header from './components/Header';
import Hero from './components/Hero';
import FeaturesBar from './components/FeaturesBar';
import BikesCatalog from './components/BikesCatalog';
import WhyBalanza from './components/WhyBalanza';
import OurStory from './components/OurStory';
import AssemblyPage from './components/AssemblyPage';
import InstagramFeed from './components/InstagramFeed';
import Blogs from './components/Blogs';
import BlogsPage from './components/BlogsPage';
import ContactPage from './components/ContactPage';
import OurStoryPage from './components/OurStoryPage';
import FAQsPage from './components/FAQsPage';
import PrivacyPolicyPage from './components/PrivacyPolicyPage';
import TermsPage from './components/TermsPage';
import ShippingPage from './components/ShippingPage';
import ReturnsPage from './components/ReturnsPage';
import NewsletterAndTrust from './components/NewsletterAndTrust';
import Footer from './components/Footer';
import DrawersAndModals from './components/DrawersAndModals';
import AccountModal from './components/AccountModal';
import AdminPanel from './components/AdminPanel';
import InfoModal from './components/InfoModal';
import AdminLogin from './components/AdminLogin';
import { AppProvider, useApp } from './context/AppContext';
import React, { useState, useEffect } from 'react';

function MainLayout() {
  const { isAdminOpen, setAdminOpen, activePage } = useApp();
  const [currentUrlPath, setCurrentUrlPath] = useState(window.location.pathname);

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentUrlPath(window.location.pathname);
    };
    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  if (currentUrlPath === '/admin/login') {
    return <AdminLogin />;
  }

  if (currentUrlPath === '/admin') {
    const hasToken = localStorage.getItem('balanza_admin_jwt');
    if (!hasToken) {
      setTimeout(() => {
        window.history.replaceState({}, '', '/admin/login');
        window.dispatchEvent(new Event('popstate'));
      }, 0);
      return (
        <div className="min-h-screen bg-[#0A0D14] flex items-center justify-center font-sans text-slate-400">
          Redirecting to security lock gate clearance...
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-[#0A0D14] p-2 sm:p-8 flex items-center justify-center font-sans">
        <AdminPanel 
          isOpen={true} 
          onClose={() => {
            window.history.pushState({}, '', '/');
            window.dispatchEvent(new Event('popstate'));
          }} 
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-[#BFEC53] selection:text-slate-950">
      <Header />
      
      <main>
        {activePage === 'home' ? (
          <>
            <Hero />
            <BikesCatalog />
            <FeaturesBar />
            <WhyBalanza />
            <OurStory />
            <InstagramFeed />
            <Blogs />
            <NewsletterAndTrust />
          </>
        ) : activePage === 'contact' ? (
          <ContactPage />
        ) : activePage === 'story' ? (
          <OurStoryPage />
        ) : activePage === 'assembly' ? (
          <AssemblyPage />
        ) : activePage === 'faqs' ? (
          <FAQsPage />
        ) : activePage === 'privacy' ? (
          <PrivacyPolicyPage />
        ) : activePage === 'terms' ? (
          <TermsPage />
        ) : activePage === 'shipping' ? (
          <ShippingPage />
        ) : activePage === 'returns' ? (
          <ReturnsPage />
        ) : (
          <BlogsPage />
        )}
      </main>

      <Footer />
      <DrawersAndModals />
      <AccountModal />
      <InfoModal />
      <AdminPanel isOpen={isAdminOpen} onClose={() => setAdminOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}

