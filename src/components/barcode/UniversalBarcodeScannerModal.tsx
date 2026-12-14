import React, { useState, useEffect, useRef } from 'react';
import { Modal, Input, Button, Tag, message } from 'antd';
import { Camera, Barcode as BarcodeIcon, CheckCircle2, AlertCircle, RefreshCw, X } from 'lucide-react';

interface UniversalBarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (barcode: string) => void;
  title?: string;
  expectedCategory?: string;
}

export const UniversalBarcodeScannerModal: React.FC<UniversalBarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
  title = 'Scan Product Barcode',
  expectedCategory,
}) => {
  const [manualInput, setManualInput] = useState('');
  const [scannerActive, setScannerActive] = useState(true);
  const [lastScanned, setLastScanned] = useState<string | null>(null);
  const inputRef = useRef<any>(null);

  // Focus the input whenever modal opens to capture hardware USB/Bluetooth barcode scanner input
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
      setScannerActive(true);
    }
  }, [isOpen]);

  // Handle hardware scanner or Enter key
  const handleScanSubmit = () => {
    const code = manualInput.trim();
    if (!code) return;

    setLastScanned(code);
    onScanSuccess(code);
    setManualInput('');
  };

  return (
    <Modal
      open={isOpen}
      onCancel={onClose}
      footer={null}
      width={520}
      destroyOnHidden
      centered
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 0 8px' }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: 'linear-gradient(135deg, #19153B 0%, #583EC7 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              boxShadow: '0 4px 14px rgba(88, 62, 199, 0.28)',
              flexShrink: 0,
            }}
          >
            <Camera size={20} />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: '#19153B', letterSpacing: '-0.01em' }}>{title}</div>
            <div style={{ fontSize: 12, color: '#64748B', fontWeight: 500 }}>
              Compatible with USB/Bluetooth Handheld Scanners & Camera
            </div>
          </div>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 10 }}>
        {/* Animated Cyberpunk High-Tech Scanner Viewfinder Simulation */}
        <div
          style={{
            position: 'relative',
            height: '200px',
            background: 'linear-gradient(180deg, #0B0F19 0%, #15102A 100%)',
            borderRadius: '16px',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            border: '1px solid #2D2254',
            boxShadow: 'inset 0 0 40px rgba(88, 62, 199, 0.2), 0 8px 24px rgba(0, 0, 0, 0.2)',
          }}
        >
          {/* Subtle Cyber Grid Lines Background */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: 'radial-gradient(rgba(110, 86, 207, 0.15) 1px, transparent 1px)',
              backgroundSize: '16px 16px',
              opacity: 0.6,
            }}
          />

          {/* Viewfinder Target Box with glowing corner reticles */}
          <div
            style={{
              width: '280px',
              height: '115px',
              border: '1px solid rgba(139, 92, 246, 0.4)',
              borderRadius: '12px',
              position: 'relative',
              boxShadow: '0 0 25px rgba(110, 86, 207, 0.25)',
              background: 'rgba(25, 21, 59, 0.35)',
              backdropFilter: 'blur(4px)',
            }}
          >
            {/* 4 Corner Crosshairs */}
            <div style={{ position: 'absolute', top: -1, left: -1, width: 14, height: 14, borderTop: '3px solid #A78BFA', borderLeft: '3px solid #A78BFA', borderTopLeftRadius: 10 }} />
            <div style={{ position: 'absolute', top: -1, right: -1, width: 14, height: 14, borderTop: '3px solid #A78BFA', borderRight: '3px solid #A78BFA', borderTopRightRadius: 10 }} />
            <div style={{ position: 'absolute', bottom: -1, left: -1, width: 14, height: 14, borderBottom: '3px solid #A78BFA', borderLeft: '3px solid #A78BFA', borderBottomLeftRadius: 10 }} />
            <div style={{ position: 'absolute', bottom: -1, right: -1, width: 14, height: 14, borderBottom: '3px solid #A78BFA', borderRight: '3px solid #A78BFA', borderBottomRightRadius: 10 }} />

            {/* Glowing Laser Scan Bar */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 8,
                right: 8,
                height: '2px',
                background: 'linear-gradient(90deg, rgba(239, 68, 68, 0) 0%, #EF4444 20%, #F87171 50%, #EF4444 80%, rgba(239, 68, 68, 0) 100%)',
                boxShadow: '0 0 14px #EF4444, 0 0 4px #FCA5A5',
                animation: 'luxuryScannerLaser 2.2s infinite ease-in-out',
              }}
            />
          </div>

          <style>
            {`
              @keyframes luxuryScannerLaser {
                0% { top: 8%; opacity: 0.9; }
                50% { top: 88%; opacity: 1; }
                100% { top: 8%; opacity: 0.9; }
              }
            `}
          </style>

          <div
            style={{
              position: 'relative',
              fontSize: '11.5px',
              color: '#DDD6FE',
              marginTop: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontWeight: 600,
              letterSpacing: '0.02em',
              background: 'rgba(15, 23, 42, 0.65)',
              padding: '4px 12px',
              borderRadius: '20px',
              border: '1px solid rgba(139, 92, 246, 0.3)',
            }}
          >
            <BarcodeIcon size={14} style={{ color: '#A78BFA' }} /> Point scanner at product barcode or type SKU below
          </div>
        </div>

        {/* Input listener for USB Laser Barcode Guns */}
        <div
          style={{
            background: 'linear-gradient(135deg, #FAF8FF 0%, #FFFFFF 100%)',
            padding: '16px 18px',
            borderRadius: 14,
            border: '1px solid #ECE8F6',
            boxShadow: '0 2px 10px rgba(110, 86, 207, 0.04)',
          }}
        >
          <label style={{ fontSize: 12, fontWeight: 800, color: '#19153B', display: 'block', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            Barcode / SKU Reader Stream:
          </label>
          <div style={{ display: 'flex', gap: 10 }}>
            <Input
              ref={inputRef}
              placeholder="Awaiting scanner input... (e.g. 890102030401)"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleScanSubmit();
                }
              }}
              prefix={<BarcodeIcon size={16} style={{ color: '#583EC7', marginRight: 4 }} />}
              style={{
                height: 42,
                borderRadius: 10,
                fontSize: 13,
                fontFamily: 'monospace',
                fontWeight: 700,
                borderColor: '#DDD6FE',
                background: '#FFFFFF',
              }}
              autoFocus
            />
            <Button
              type="primary"
              onClick={handleScanSubmit}
              style={{
                height: 42,
                borderRadius: 10,
                fontWeight: 700,
                fontSize: 12.5,
                background: 'linear-gradient(135deg, #19153B 0%, #583EC7 100%)',
                borderColor: '#583EC7',
                boxShadow: '0 4px 12px rgba(88, 62, 199, 0.28)',
                padding: '0 20px',
                whiteSpace: 'nowrap',
              }}
            >
              Simulate Scan
            </Button>
          </div>
        </div>

        {/* Quick Test Barcode Buttons */}
        <div>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: '#64748B', display: 'block', marginBottom: 8 }}>
            Quick Click Demo Barcodes:
          </span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['890102030401', '890102030402', '890102030403', '890102030404', '890102030405'].map((bc) => (
              <span
                key={bc}
                onClick={() => {
                  setLastScanned(bc);
                  onScanSuccess(bc);
                }}
                style={{
                  cursor: 'pointer',
                  fontFamily: 'monospace',
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#583EC7',
                  background: '#F5F3FF',
                  border: '1px solid #DDD6FE',
                  padding: '5px 12px',
                  borderRadius: 8,
                  transition: 'all 0.15s ease',
                  boxShadow: '0 1px 3px rgba(88, 62, 199, 0.08)',
                }}
              >
                {bc}
              </span>
            ))}
          </div>
        </div>

        {lastScanned && (
          <div
            style={{
              background: '#ECFDF5',
              border: '1px solid #A7F3D0',
              borderRadius: 10,
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 12.5,
              color: '#065F46',
            }}
          >
            <CheckCircle2 size={18} style={{ color: '#059669', flexShrink: 0 }} />
            <span>
              Last Scanned Barcode: <strong style={{ fontFamily: 'monospace', color: '#047857' }}>{lastScanned}</strong>
            </span>
          </div>
        )}
      </div>
    </Modal>
  );
};
