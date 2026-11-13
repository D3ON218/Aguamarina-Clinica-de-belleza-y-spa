/** Error con código HTTP que se muestra tal cual al cliente (mensajes pensados para personas, sin datos internos). */
export class ErrorHttp extends Error {
  constructor(status, mensaje, extra = {}) { super(mensaje); this.status = status; this.extra = extra; }
}
