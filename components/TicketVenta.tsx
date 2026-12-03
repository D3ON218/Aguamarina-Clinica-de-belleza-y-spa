import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Feedback';
import { Card } from '@/components/ui/Layout';
import { colors, radius } from '@/constants/theme';
import { armarTicket, correoValido, enviarPorCorreo, enviarPorWhatsApp, telefonoValido } from '@/lib/ticket';
import type { Venta } from '@/lib/types';

/**
 * Ticket de una venta: vista previa y envío por WhatsApp o correo. "No enviar" lo cierra sin mandar nada;
 * el ticket se puede volver a generar después desde las ventas de los últimos 30 días.
 */
export function TicketVenta({ venta, cliente, correoInicial = '', telefonoInicial = '', onCerrar }: { venta: Venta; cliente?: string; correoInicial?: string; telefonoInicial?: string; onCerrar: () => void }) {
  const [telefono, setTelefono] = useState(telefonoInicial);
  const [correo, setCorreo] = useState(correoInicial);
  const [error, setError] = useState<string>();
  const texto = armarTicket(venta, cliente);

  const whatsapp = () => {
    if (!telefonoValido(telefono)) return setError('Escribe el WhatsApp a 10 dígitos.');
    setError(undefined);
    void enviarPorWhatsApp(telefono, texto).catch(() => setError('No se pudo abrir WhatsApp.'));
  };
  const email = () => {
    if (!correoValido(correo)) return setError('Escribe un correo válido.');
    setError(undefined);
    void enviarPorCorreo(correo, texto).catch(() => setError('No se pudo abrir el programa de correo.'));
  };

  return (
    <Card style={{ gap: 10 }}>
      <Text style={styles.titulo}>Ticket de la venta</Text>
      <View style={styles.papel}><Text style={styles.ticket}>{texto}</Text></View>
      {error ? <Notice tipo="error">{error}</Notice> : null}
      <Field etiqueta="WhatsApp del cliente (10 dígitos)" keyboardType="phone-pad" value={telefono} onChangeText={setTelefono} maxLength={15} />
      <Button bloque titulo="Enviar por WhatsApp" onPress={whatsapp} />
      <Field etiqueta="Correo del cliente" keyboardType="email-address" autoCapitalize="none" value={correo} onChangeText={setCorreo} />
      <Button bloque variante="secundario" titulo="Enviar por correo" onPress={email} />
      <Button bloque variante="fantasma" titulo="No enviar ticket" onPress={onCerrar} />
    </Card>
  );
}

const styles = StyleSheet.create({
  titulo: { fontSize: 18, fontWeight: 'bold', color: colors.texto },
  papel: { backgroundColor: colors.perla, borderRadius: radius.tarjeta, padding: 14, borderWidth: 1, borderColor: colors.borde },
  ticket: { fontFamily: 'monospace', fontSize: 13, color: colors.texto, lineHeight: 20 },
});
