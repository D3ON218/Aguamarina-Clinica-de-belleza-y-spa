import { cssVariables, fonts } from './theme';

export const chartCss = `
@keyframes am-draw{to{stroke-dashoffset:0}}
@keyframes am-grow{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes am-fade{from{opacity:0}to{opacity:1}}
[data-draw]{stroke-dasharray:1;stroke-dashoffset:1;animation:am-draw 1.4s cubic-bezier(.3,.6,.2,1) .1s forwards}
[data-grow]{transform-box:fill-box;transform-origin:50% 100%;animation:am-grow .8s cubic-bezier(.2,.7,.2,1) both;animation-delay:var(--d,0s)}
@keyframes am-growx{from{transform:scaleX(0)}to{transform:scaleX(1)}}
[data-barra]{transform-origin:left center;animation:am-growx .9s cubic-bezier(.2,.7,.2,1) both}
[data-fadein]{animation:am-fade .9s ease .5s both}
`;
const chartCssRef = chartCss;

/**
 * CSS global (se inyecta en app/+html.tsx). Concentra TODO el movimiento del sitio
 * para poder revisarlo/ajustarlo en un solo lugar y respetar `prefers-reduced-motion`.
 *
 * Criterio: el movimiento "propio" (sin que la persona haga nada) se limita a DOS
 * momentos: la entrada escalonada del titular del hero y la ola de agua. Todo lo
 * demás responde a una acción (hover, foco, clic, entrar en pantalla una sola vez).
 */
export const globalCss = `
${cssVariables()}
${chartCssRef}
html,body{background:var(--c-fondoClaro);margin:0}
body{font-family:${fonts.cuerpo};-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
::selection{background:var(--c-loto);color:#fff}
:focus-visible{outline:2px solid var(--c-acento);outline-offset:3px;border-radius:6px}
a{text-decoration:none}

/* --- Entrada del hero (una sola secuencia orquestada) --- */
@keyframes am-rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@keyframes am-float{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(28px,-22px) scale(1.08)}}
[data-anim="float"]{animation:am-float 16s ease-in-out infinite;animation-delay:var(--d,0s)}
@keyframes am-ripple{from{transform:scale(.6);opacity:.55}to{transform:scale(2.1);opacity:0}}
[data-anim="ripple"]{animation:am-ripple .55s ease-out both}
@keyframes am-pop{0%{transform:scale(1)}40%{transform:scale(.82)}100%{transform:scale(1)}}
[data-anim="pop"]{animation:am-pop .32s cubic-bezier(.34,1.56,.64,1)}
[data-anim="rise"]{animation:am-rise .9s cubic-bezier(.2,.7,.2,1) both;animation-delay:var(--d,0s)}

/* --- Ola de agua: deriva lenta y continua --- */
@keyframes am-drift{from{transform:translateX(0)}to{transform:translateX(-50%)}}
[data-anim="drift"]{animation:am-drift 28s linear infinite;width:200%}
[data-anim="drift-slow"]{animation:am-drift 46s linear infinite;width:200%}

/* --- Revelado al hacer scroll: sutil y una sola vez --- */
[data-reveal]{opacity:0;transform:translateY(14px);transition:opacity .8s ease,transform .8s cubic-bezier(.2,.7,.2,1);transition-delay:var(--d,0ms)}
[data-reveal][data-in="1"]{opacity:1;transform:none}

/* --- Transición entre páginas --- */
@keyframes am-page{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
[data-page]{animation:am-page .45s ease both}

/* --- Microinteracciones de botones y enlaces --- */
[role="button"],[role="link"],a{transition:transform .18s ease,box-shadow .2s ease,background-color .2s ease,border-color .2s ease,opacity .2s ease}
[role="button"]:not([aria-disabled="true"]):not(:disabled):hover{transform:translateY(-1px)}
[role="button"]:not([aria-disabled="true"]):not(:disabled):active{transform:translateY(0) scale(.975)}
[data-lift]{transition:transform .3s cubic-bezier(.2,.7,.2,1),box-shadow .3s ease}
[data-lift]:hover{transform:translateY(-4px)}

/* --- Skeletons --- */
@keyframes am-shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
[data-skeleton]{background:linear-gradient(90deg,var(--c-borde) 25%,var(--c-aguaSuave) 50%,var(--c-borde) 75%);background-size:200% 100%;animation:am-shimmer 1.6s ease-in-out infinite}

/* --- Pantalla de carga inicial --- */
@keyframes am-breathe{0%,100%{opacity:.55;transform:scale(.97)}50%{opacity:1;transform:scale(1)}}
#am-splash{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;background:var(--c-perla);transition:opacity .5s ease,visibility .5s}
#am-splash.out{opacity:0;visibility:hidden}
#am-splash svg{width:96px;height:96px;animation:am-breathe 2.2s ease-in-out infinite}
#am-splash span{font:600 20px ${fonts.titulo};letter-spacing:.14em;color:var(--c-textoSecundario)}

@media (prefers-reduced-motion:reduce){
  *,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
  [data-reveal]{opacity:1;transform:none}
}
`;
