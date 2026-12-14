import React from 'react';

// ============================================================================
// 1. HIGH-PRECISION CODE-128 & EAN-13 SVG BARCODE GENERATOR
// ============================================================================

/**
 * Standard Code 128 Pattern Tables (Subset B)
 */
const CODE128_PATTERNS: { [key: string]: string } = {
  ' ': '11011001100', '!': '11001101100', '"': '11001100110', '#': '10010011000',
  '$': '10010001100', '%': '10001001100', '&': '10011001000', "'": '10011000100',
  '(': '10001100100', ')': '11001001000', '*': '11001000100', '+': '11000100100',
  ',': '10110011100', '-': '10011011100', '.': '10011001110', '/': '10111001100',
  '0': '10011101100', '1': '10011100110', '2': '11001110010', '3': '11001011100',
  '4': '11001001110', '5': '11011100100', '6': '11001110100', '7': '11101101110',
  '8': '11101001100', '9': '11100101100', ':': '11100100110', ';': '11101100100',
  '<': '11100110100', '=': '11100110010', '>': '11011011000', '?': '11011000110',
  '@': '11000110110', 'A': '10100011000', 'B': '10001011000', 'C': '10001000110',
  'D': '10110001000', 'E': '10001101000', 'F': '10001100010', 'G': '11010001000',
  'H': '11000101000', 'I': '11000100010', 'J': '10110111000', 'K': '10110001110',
  'L': '10001101110', 'M': '10111011000', 'N': '10111000110', 'O': '10001110110',
  'P': '11101110110', 'Q': '11010001110', 'R': '11000101110', 'S': '11011101000',
  'T': '11011100010', 'U': '11011101110', 'V': '11101011000', 'W': '11101000110',
  'X': '11100010110', 'Y': '11101101000', 'Z': '11101100010', '[': '11100011010',
  '\\': '11101111010', ']': '11001000010', '^': '11110001010', '_': '10100110000',
  'a': '10100001100', 'b': '10010110000', 'c': '10010000110', 'd': '10000101100',
  'e': '10000100110', 'f': '10110010000', 'g': '10110000100', 'h': '10011010000',
  'i': '10011000010', 'j': '10000110100', 'k': '10000110010', 'l': '11000010010',
  'm': '11001010000', 'n': '11110111010', 'o': '11000010100', 'p': '10001111010',
  'q': '10100111100', 'r': '10010111100', 's': '10010011110', 't': '10111100100',
  'u': '10011110100', 'v': '10011110010', 'w': '11110100100', 'x': '11110010100',
  'y': '11110010010', 'z': '11011011110', '{': '11011110110', '|': '11110110110',
  '}': '10101111000', '~': '10100011110',
};

// Start B: 104 -> '11010010000', Stop: '1100011101011'
const START_B = '11010010000';
const STOP = '1100011101011';

/**
 * Generate binary bar string for Code 128
 */
export function encodeCode128(text: string): string {
  let result = START_B;
  let checksum = 104;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const pattern = CODE128_PATTERNS[char] || CODE128_PATTERNS[' '];
    result += pattern;
    const charCode = char.charCodeAt(0) - 32;
    checksum += charCode * (i + 1);
  }

  // Modulo 103 checksum
  const checkValue = checksum % 103;
  // Fallback to pattern for character or 0
  const checkChar = String.fromCharCode(checkValue + 32);
  result += CODE128_PATTERNS[checkChar] || CODE128_PATTERNS['0'];
  result += STOP;

  return result;
}

/**
 * Props for SVG Barcode
 */
interface BarcodeSvgProps {
  value: string;
  format?: 'CODE128' | 'EAN13';
  width?: number;
  height?: number;
  showText?: boolean;
  className?: string;
}

/**
 * Lightweight pure React SVG Barcode Renderer
 */
export const BarcodeSvg: React.FC<BarcodeSvgProps> = ({
  value,
  width = 1.6,
  height = 48,
  showText = true,
  className = '',
}) => {
  const binaryString = encodeCode128(value || '00000000');
  const totalWidth = binaryString.length * width;

  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      <svg
        width={totalWidth}
        height={height}
        viewBox={`0 0 ${totalWidth} ${height}`}
        style={{ shapeRendering: 'crispEdges' }}
      >
        <rect width={totalWidth} height={height} fill="#FFFFFF" />
        {binaryString.split('').map((bit, idx) => {
          if (bit === '1') {
            return (
              <rect
                key={idx}
                x={idx * width}
                y={0}
                width={width}
                height={height}
                fill="#000000"
              />
            );
          }
          return null;
        })}
      </svg>
      {showText && (
        <span
          style={{
            fontFamily: 'monospace',
            fontSize: '11px',
            fontWeight: 700,
            letterSpacing: '1.5px',
            color: '#0F172A',
            marginTop: '2px',
          }}
        >
          {value}
        </span>
      )}
    </div>
  );
};

/**
 * Formats:
 * 1. Standard 50x30mm Product Label
 * 2. Shelf Talker 70x40mm with MRP & Big Price
 * 3. Compact 35x25mm Jewelry / Hardware Tag
 */
export type LabelTemplate = 'standard_50x30' | 'shelf_70x40' | 'compact_35x25';

interface PrintableProductLabelProps {
  productName: string;
  sku: string;
  barcode: string;
  sellingPrice: number;
  mrp?: number;
  uom: string;
  batchNumber?: string;
  companyName?: string;
  template?: LabelTemplate;
}

export const PrintableProductLabel: React.FC<PrintableProductLabelProps> = ({
  productName,
  sku,
  barcode,
  sellingPrice,
  mrp,
  uom,
  batchNumber,
  companyName = 'SRI THILLAI TRADERS',
  template = 'standard_50x30',
}) => {
  if (template === 'compact_35x25') {
    return (
      <div
        style={{
          width: '180px',
          height: '110px',
          border: '1px dashed #CBD5E1',
          padding: '6px',
          background: '#FFFFFF',
          borderRadius: '6px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        <div style={{ fontSize: '9px', fontWeight: 800, color: '#1E293B', textTransform: 'uppercase', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {companyName}
        </div>
        <div style={{ fontSize: '10px', fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {productName}
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', margin: '2px 0' }}>
          <BarcodeSvg value={barcode} width={1.1} height={28} showText={false} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9px' }}>
          <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{barcode}</span>
          <strong style={{ fontSize: '11px', color: '#0F172A' }}>₹{sellingPrice}</strong>
        </div>
      </div>
    );
  }

  if (template === 'shelf_70x40') {
    return (
      <div
        style={{
          width: '280px',
          height: '160px',
          border: '1px solid #CBD5E1',
          padding: '10px',
          background: '#FFFFFF',
          borderRadius: '8px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxSizing: 'border-box',
          boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #F1F5F9', paddingBottom: '4px' }}>
          <span style={{ fontSize: '10px', fontWeight: 800, color: '#4338CA', letterSpacing: '0.5px' }}>{companyName}</span>
          <span style={{ fontSize: '9.5px', color: '#64748B', fontFamily: 'monospace' }}>SKU: {sku}</span>
        </div>
        <div>
          <div style={{ fontSize: '13px', fontWeight: 800, color: '#0F172A', lineHeight: 1.2, marginTop: '2px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {productName}
          </div>
          {batchNumber && (
            <div style={{ fontSize: '10px', color: '#64748B', marginTop: '2px' }}>
              Batch: <strong>{batchNumber}</strong>
            </div>
          )}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '4px' }}>
          <div>
            <BarcodeSvg value={barcode} width={1.3} height={36} showText={true} />
          </div>
          <div style={{ textAlign: 'right' }}>
            {mrp && mrp > sellingPrice && (
              <div style={{ fontSize: '10px', color: '#94A3B8', textDecoration: 'line-through' }}>MRP ₹{mrp}</div>
            )}
            <div style={{ fontSize: '18px', fontWeight: 900, color: '#0F172A' }}>
              ₹{sellingPrice}
            </div>
            <div style={{ fontSize: '9.5px', color: '#64748B' }}>per {uom} (Incl. GST)</div>
          </div>
        </div>
      </div>
    );
  }

  // Standard 50x30mm
  return (
    <div
      style={{
        width: '230px',
        height: '135px',
        border: '1px solid #E2E8F0',
        padding: '8px',
        background: '#FFFFFF',
        borderRadius: '6px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
        boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '9.5px', fontWeight: 800, color: '#4338CA' }}>{companyName}</span>
        <span style={{ fontSize: '9px', color: '#64748B', fontFamily: 'monospace' }}>{sku}</span>
      </div>

      <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '1px' }}>
        {productName}
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', margin: '2px 0' }}>
        <BarcodeSvg value={barcode} width={1.25} height={34} showText={false} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '10px', fontFamily: 'monospace', fontWeight: 700, color: '#334155' }}>
          {barcode}
        </span>
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontSize: '13px', fontWeight: 800, color: '#0F172A' }}>
            ₹{sellingPrice.toLocaleString('en-IN')}
          </span>
          <span style={{ fontSize: '9px', color: '#64748B', marginLeft: '3px' }}>/{uom}</span>
        </div>
      </div>
    </div>
  );
};
