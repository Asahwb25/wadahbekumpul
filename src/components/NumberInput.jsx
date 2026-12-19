import React, { useLayoutEffect, useRef } from 'react';

// Kembaran MoneyInput untuk angka yang boleh berdesimal (mis. isi kemasan 1,5 liter).
// value dan onChange memakai string dengan titik sebagai desimal ("1250.5"),
// sedangkan tampilannya format Indonesia ("1.250,5").
// Tanda minus, huruf, dan "e" tidak bisa diketik. Set decimals={0} untuk bilangan bulat.
const toDisplay = (value) => {
  if (value === '' || value === null || value === undefined) return '';
  const [intPart, decPart] = String(value).split('.');
  const formatted = Number(intPart || 0).toLocaleString('id-ID');
  return decPart === undefined ? formatted : `${formatted},${decPart}`;
};

export default function NumberInput({
  value,
  onChange,
  decimals = 3,
  maxIntDigits = 9,
  className = '',
  ...props
}) {
  const inputRef = useRef(null);
  const charsBeforeCaret = useRef(null);

  const handleChange = (event) => {
    const raw = event.target.value;
    const caret = event.target.selectionStart ?? raw.length;
    // Posisi kursor dilacak lewat jumlah angka dan koma sebelum kursor
    charsBeforeCaret.current = raw.slice(0, caret).replace(/[^\d,]/g, '').length;

    const cleaned = raw.replace(/[^\d,]/g, '');
    const commaAt = decimals > 0 ? cleaned.indexOf(',') : -1;
    const intRaw = commaAt === -1 ? cleaned.replace(/,/g, '') : cleaned.slice(0, commaAt);
    const decRaw = commaAt === -1 ? null : cleaned.slice(commaAt + 1).replace(/,/g, '').slice(0, decimals);
    const intDigits = intRaw.slice(0, maxIntDigits).replace(/^0+(?=\d)/, '');

    onChange(decRaw === null ? intDigits : `${intDigits || '0'}.${decRaw}`);
  };

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input || charsBeforeCaret.current === null) return;
    if (document.activeElement === input) {
      let seen = 0;
      let index = 0;
      while (index < input.value.length && seen < charsBeforeCaret.current) {
        if (/[\d,]/.test(input.value[index])) seen += 1;
        index += 1;
      }
      input.setSelectionRange(index, index);
    }
    charsBeforeCaret.current = null;
  });

  return (
    <input
      {...props}
      ref={inputRef}
      type="text"
      inputMode={decimals > 0 ? 'decimal' : 'numeric'}
      autoComplete="off"
      value={toDisplay(value)}
      onChange={handleChange}
      className={className}
    />
  );
}