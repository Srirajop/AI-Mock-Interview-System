import React from 'react';
import Hero from '../components/Hero';
import Navbar from '../components/Navbar';

const Landing: React.FC = () => {
  return (
    <div className="bg-[#161a20] min-h-screen relative">
      <Navbar />
      {/* Hero Section */}
      <Hero />
      
      {/* Other sections can be added here later */}
      {/* <Features /> */}
      {/* <About /> */}
      {/* <Footer /> */}
    </div>
  );
};

export default Landing;
