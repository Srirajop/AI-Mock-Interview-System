import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const Hero: React.FC = () => {
  const navigate = useNavigate();

  return (
    <section className="relative w-full min-h-screen overflow-hidden bg-[#21346e] flex flex-col items-start pt-32 md:pt-48 px-6 md:px-12 lg:px-24">
      {/* Background Video */}
      <div className="absolute inset-0 z-0">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover opacity-60 md:opacity-70"
        >
          <source
            src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260206_044704_dd33cb15-c23f-4cfc-aa09-a0465d4dcb54.mp4"
            type="video/mp4"
          />
        </video>
        <div className="absolute inset-0 bg-gradient-to-b from-[#161a20]/20 via-transparent to-[#161a20]/40 pointer-events-none"></div>
      </div>

      {/* Content Container */}
      <div className="relative z-10 w-full max-w-7xl mx-auto md:mx-0">
        {/* Responsive Headline */}
        <h1 className="flex flex-col font-rubik font-bold uppercase text-white leading-[0.95] md:leading-tight-hero tracking-[-1.5px] md:tracking-[-4px] text-left">
          <span className="text-[42px] sm:text-6xl md:text-8xl lg:text-[100px] block mb-1 md:mb-0">MASTER THE</span>
          <span className="text-[42px] sm:text-6xl md:text-8xl lg:text-[100px] block mb-1 md:mb-0">INTERVIEW</span>
          <span className="text-[42px] sm:text-6xl md:text-8xl lg:text-[100px] block">WITH AI</span>
        </h1>

        <p className="mt-6 md:mt-8 text-gray-300 text-sm md:text-xl max-w-lg md:max-w-2xl font-rubik leading-relaxed px-1 md:px-0">
          Upload your resume and practice with our AI-powered mock interviewer. 
          Get real-time feedback and boost your confidence today.
        </p>

        {/* Custom SVG CTA Button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => navigate('/register')}
          className="relative mt-10 md:mt-12 w-[160px] md:w-[184px] h-[55px] md:h-[65px] flex items-center justify-center group focus:outline-none self-start"
        >
          <svg
            viewBox="0 0 184 65"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="absolute inset-0 w-full h-full text-white fill-current drop-shadow-lg"
          >
            <path
              d="M0 8C0 3.58172 3.58172 0 8 0H160.542C163.665 0 166.529 1.81226 167.87 4.63412L182.25 35.0341C183.398 37.4593 183.398 40.2407 182.25 42.6659L167.87 73.0659C166.529 75.8877 163.665 77.7 160.542 77.7H8C3.58172 77.7 0 74.1183 0 69.7V8Z"
              transform="scale(1, 0.83)"
            />
          </svg>
          
          <span className="relative z-10 font-rubik font-bold uppercase text-[16px] md:text-[20px] text-[#161a20] tracking-tight">
            GET STARTED
          </span>
        </motion.button>
      </div>

      {/* ID Containers for future Spline 3D additions */}
      <div className="absolute inset-0 z-0 pointer-events-none" id="hero-spline-layer"></div>
      <div className="absolute inset-0 z-20 pointer-events-none" id="foreground-spline-layer"></div>
    </section>
  );
};

export default Hero;
