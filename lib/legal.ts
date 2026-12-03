/**
 * Textos legales del sitio (borrador de BridgeCode Solutions para Agua Marina).
 * ⚠️ Deben revisarse y aprobarse por la clínica (y, de ser posible, por un abogado) antes de publicarse:
 * datos del responsable, plazos y medios de contacto son los que hoy aparecen en el sitio.
 */
export type TipoLegal = 'privacidad' | 'terminos';

export interface SeccionLegal { titulo: string; parrafos: string[] }
export interface DocumentoLegal { titulo: string; actualizado: string; secciones: SeccionLegal[] }

const ACTUALIZADO = 'Última actualización: diciembre de 2026';

export const LEGAL: Record<TipoLegal, DocumentoLegal> = {
  privacidad: {
    titulo: 'Aviso de privacidad',
    actualizado: ACTUALIZADO,
    secciones: [
      { titulo: '¿Quién es el responsable?', parrafos: ['Agua Marina · Clínica de belleza & Spa, con domicilio en Zamora de Hidalgo, Michoacán, es responsable del tratamiento de tus datos personales, conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP).'] },
      { titulo: 'Datos que recabamos', parrafos: [
        'Datos de identificación y contacto: nombre, apellidos, correo electrónico y, si lo deseas, teléfono.',
        'Datos personales sensibles de salud: alergias, lesiones o dolores, padecimientos crónicos y observaciones que escribes en tu cuestionario de salud. Los pedimos únicamente para atenderte de forma segura.',
        'Datos opcionales: tu foto de perfil y las opiniones que decidas publicar sobre un servicio.',
        'Datos de uso: tus citas, servicios contratados y compras realizadas en la clínica.' ] },
      { titulo: '¿Para qué los usamos?', parrafos: [
        'Finalidades necesarias: crear y administrar tu cuenta, agendar y gestionar tus citas, valorar si un tratamiento es adecuado para ti, emitir tickets y darte seguimiento.',
        'Finalidades adicionales: mostrar tu opinión en la página principal (solo si la envías y la administradora la selecciona) y, si lo marcas, mostrar tu foto junto a ella. Puedes retirar tu foto de una opinión cuando quieras.' ] },
      { titulo: 'Tu cuestionario de salud', parrafos: ['Tu cuestionario se guarda cifrado y solo lo consulta la administradora de la clínica para preparar tu atención. Al aceptar este aviso consientes de forma expresa el tratamiento de estos datos sensibles. Puedes actualizarlo en “Mi perfil” cuando algo cambie.'] },
      { titulo: 'Transferencias', parrafos: ['No vendemos ni compartimos tus datos con terceros, salvo que la ley lo exija o una autoridad competente lo solicite.',
        'Si eliges “Continuar con Google”, Google nos confirma tu nombre y tu correo (no recibimos tu contraseña de Google). Para enviarte el correo de verificación usamos un proveedor de envío de correos, que solo recibe tu correo y el mensaje a entregar.'] },
      { titulo: 'Tus derechos (ARCO)', parrafos: ['Puedes acceder a tus datos, rectificarlos, cancelarlos u oponerte a su tratamiento, así como revocar tu consentimiento. Gran parte puedes hacerlo tú desde “Mi perfil”; para el resto, escríbenos o llámanos a los medios de contacto del sitio (WhatsApp o teléfono 351 100 3704). Si eliminas tu cuenta, esta se deshabilita y ya no podrás entrar; por seguridad y por tu historial de servicios, la clínica conserva los registros.'] },
      { titulo: 'Seguridad y almacenamiento en tu navegador', parrafos: ['Protegemos tus datos con medidas técnicas y administrativas razonables (contraseñas cifradas, sesiones seguras, cuestionario cifrado). El sitio guarda en tu navegador solo tus preferencias de idioma y tema, y la sesión que mantiene tu acceso; no usa cookies de publicidad.'] },
      { titulo: 'Uso de inteligencia artificial', parrafos: [
        'Este sitio no usa sistemas de inteligencia artificial para tomar decisiones sobre ti, ni para analizar tu cuestionario de salud, tus citas o tus datos personales. Tus datos no se usan para entrenar modelos de inteligencia artificial.',
        'Para construir el sitio, el equipo de BridgeCode Solutions utilizó herramientas de inteligencia artificial generativa como apoyo en la programación y en la redacción de algunos textos. El resultado fue revisado por el equipo.' ] },
      { titulo: 'Cambios a este aviso', parrafos: ['Si el aviso cambia, publicaremos la nueva versión en este sitio. Te recomendamos revisarlo de vez en cuando.'] },
    ],
  },
  terminos: {
    titulo: 'Términos y condiciones',
    actualizado: ACTUALIZADO,
    secciones: [
      { titulo: 'Aceptación', parrafos: ['Al usar este sitio y crear una cuenta aceptas estos términos y el aviso de privacidad. Si no estás de acuerdo, te pedimos no utilizarlo.'] },
      { titulo: 'Tu cuenta', parrafos: ['Debes dar datos verdaderos y mantener tu contraseña en secreto; eres responsable de lo que se haga con tu cuenta. Para agendar necesitas llenar tu cuestionario de salud y mantenerlo al día: si algo cambia, actualízalo antes de tu cita.'] },
      { titulo: 'Citas', parrafos: [
        'Las citas se confirman al elegir un horario libre. Puedes cancelar desde “Mis citas” con la anticipación mínima que el sitio te indique; fuera de ese plazo, comunícate con la clínica.',
        'La clínica puede reprogramar o cancelar una cita por causas de fuerza mayor y te avisará lo antes posible. Por seguridad, un tratamiento puede posponerse si tu estado de salud lo requiere.' ] },
      { titulo: 'Precios y pagos', parrafos: ['Los precios y promociones mostrados son los vigentes al consultar el sitio y pueden cambiar. El sitio no cobra en línea: el pago se realiza en el establecimiento al recibir el servicio.'] },
      { titulo: 'Opiniones', parrafos: ['Solo puedes opinar sobre citas que ya se realizaron. Al enviar una opinión autorizas que pueda mostrarse en la página principal, con tu nombre abreviado y, solo si lo marcas, tu foto. La clínica puede decidir no publicar opiniones ofensivas o que no correspondan a un servicio.'] },
      { titulo: 'Uso adecuado', parrafos: ['No debes intentar acceder a cuentas ajenas, alterar el sitio ni usarlo para fines distintos a su propósito. Podemos deshabilitar cuentas que incumplan estos términos.'] },
      { titulo: 'Contenido y responsabilidad', parrafos: ['Los textos, imágenes y marcas del sitio pertenecen a Agua Marina y no pueden usarse sin autorización. La información del sitio es orientativa y no sustituye la valoración de la persona que te atienda. Haremos lo posible por mantener el sitio disponible, sin garantizar que esté libre de interrupciones.'] },
      { titulo: 'Inteligencia artificial', parrafos: ['Declaramos que parte del sitio (su programación y algunos textos) se elaboró con ayuda de herramientas de inteligencia artificial generativa, con revisión del equipo de desarrollo. El sitio no interactúa contigo mediante un asistente de inteligencia artificial ni toma decisiones automatizadas sobre tus citas, tu salud o tu cuenta.'] },
      { titulo: 'Ley aplicable', parrafos: ['Estos términos se rigen por las leyes de México. Para cualquier controversia, las partes se someten a los tribunales competentes de Zamora de Hidalgo, Michoacán.'] },
    ],
  },
};
