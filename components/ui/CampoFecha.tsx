import { useRef } from 'react';
import { Pressable } from 'react-native';

import { Field } from '@/components/ui/Field';
import { colors } from '@/constants/theme';

/**
 * Campo de fecha AAAA-MM-DD: se puede teclear y, además, tiene un botón de calendario que abre el selector visual
 * del navegador (un <input type="date"> invisible que solo se usa para elegir; el valor sigue siendo el texto del campo).
 */
export function CampoFecha({ etiqueta, value, onChange, error }: { etiqueta: string; value: string; onChange: (v: string) => void; error?: string }) {
  const nativo = useRef<HTMLInputElement>(null);
  const abrir = () => {
    const el = nativo.current;
    if (!el) return;
    el.value = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';
    try { el.showPicker(); } catch { el.focus(); el.click(); }
  };
  return (
    <Field
      etiqueta={etiqueta}
      value={value}
      onChangeText={onChange}
      error={error}
      placeholder="AAAA-MM-DD"
      accion={
        <>
          <Pressable accessibilityRole="button" accessibilityLabel={`Elegir fecha: ${etiqueta}`} onPress={abrir} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', cursor: 'pointer' } as never}>
            <svg viewBox="0 0 24 24" width={22} height={22} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ color: colors.primario, display: 'block' }}>
              <rect x={3.5} y={5} width={17} height={15.5} rx={2.5} />
              <path d="M3.5 10h17M8 3v4M16 3v4" />
            </svg>
          </Pressable>
          <input ref={nativo} type="date" tabIndex={-1} aria-hidden onChange={(e) => { if (e.target.value) onChange(e.target.value); }} style={{ position: 'absolute', right: 0, bottom: 0, width: 1, height: 1, opacity: 0, pointerEvents: 'none', border: 0, padding: 0 }} />
        </>
      }
    />
  );
}
