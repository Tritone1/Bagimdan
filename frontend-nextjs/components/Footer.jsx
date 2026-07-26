'use client';

import Link from 'next/link';
import { Leaf, Mail, Phone, Instagram, Facebook } from 'lucide-react';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer style={{ backgroundColor: '#162b19', color: '#c4b89f', paddingTop: '60px', paddingBottom: '40px', marginTop: '60px' }}>
      <div className="max-w-7xl mx-auto px-6">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '40px', marginBottom: '50px' }}>
          {/* Brand */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              <div style={{ backgroundColor: '#e8a020', borderRadius: '8px', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: '18px' }}>🌾</span>
              </div>
              <span style={{ color: '#f5ede0', fontSize: '18px', fontWeight: 700, fontFamily: "'Playfair Display', Georgia, serif" }}>Bağımdan</span>
            </div>
            <p style={{ fontSize: '14px', lineHeight: 1.6, marginBottom: '16px' }}>
              Connecting Azerbaijani farmers directly with buyers since 2024.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px' }}>
              <span>📍</span>
              <span>Baku, Azerbaijan</span>
            </div>
          </div>

          {/* Platform */}
          <div>
            <h4 style={{ color: '#f5ede0', fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>Platform</h4>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '10px', listStyle: 'none', padding: 0, margin: 0 }}>
              <li><a href="#" style={{ color: '#c4b89f', fontSize: '14px', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#c4b89f'}>Marketplace</a></li>
              <li><a href="#" style={{ color: '#c4b89f', fontSize: '14px', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#c4b89f'}>For Farmers</a></li>
              <li><a href="#" style={{ color: '#c4b89f', fontSize: '14px', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#c4b89f'}>For Buyers</a></li>
              <li><a href="#" style={{ color: '#c4b89f', fontSize: '14px', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#c4b89f'}>Pricing</a></li>
            </ul>
          </div>

          {/* Regions */}
          <div>
            <h4 style={{ color: '#f5ede0', fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>Regions</h4>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '10px', listStyle: 'none', padding: 0, margin: 0 }}>
              <li><a href="#" style={{ color: '#c4b89f', fontSize: '14px', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#c4b89f'}>Baku</a></li>
              <li><a href="#" style={{ color: '#c4b89f', fontSize: '14px', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#c4b89f'}>Ganja</a></li>
              <li><a href="#" style={{ color: '#c4b89f', fontSize: '14px', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#c4b89f'}>Shamkir</a></li>
              <li><a href="#" style={{ color: '#c4b89f', fontSize: '14px', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#c4b89f'}>Lankaran</a></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 style={{ color: '#f5ede0', fontSize: '16px', fontWeight: 700, marginBottom: '16px' }}>Company</h4>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '10px', listStyle: 'none', padding: 0, margin: 0 }}>
              <li><a href="#" style={{ color: '#c4b89f', fontSize: '14px', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#c4b89f'}>About Us</a></li>
              <li><a href="#" style={{ color: '#c4b89f', fontSize: '14px', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#c4b89f'}>Contact</a></li>
              <li><a href="#" style={{ color: '#c4b89f', fontSize: '14px', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#c4b89f'}>Blog</a></li>
              <li><a href="#" style={{ color: '#c4b89f', fontSize: '14px', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#c4b89f'}>Careers</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '30px', textAlign: 'center' }}>
          <p style={{ color: '#8a7d6a', fontSize: '13px', marginBottom: '16px' }}>
            © {year} Bağımdan. All rights reserved.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '24px' }}>
            <a href="#" style={{ color: '#c4b89f', fontSize: '13px', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#c4b89f'}>Privacy</a>
            <a href="#" style={{ color: '#c4b89f', fontSize: '13px', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#c4b89f'}>Terms</a>
            <a href="#" style={{ color: '#c4b89f', fontSize: '13px', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={(e) => e.target.style.color = '#e8a020'} onMouseLeave={(e) => e.target.style.color = '#c4b89f'}>Support</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
