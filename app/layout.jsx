import '@fontsource-variable/onest';
import './styles.css';
import './motion.css';
import './client-overrides.css';

export const metadata = {
  title: 'КОНТУР — ворота, заборы и автоматика',
  description: 'Изготовление и монтаж ворот, калиток и ограждений. Подбор автоматики и индивидуальный расчёт въездной группы.',
};

export default function RootLayout({ children }) {
  return <html lang="ru" suppressHydrationWarning><head>
    <script id="kontur-motion-boot" dangerouslySetInnerHTML={{__html:`
      if ((location.pathname === '/' || location.pathname.startsWith('/clients/')) && !location.hash) {
        document.documentElement.dataset.motionBoot = 'preparing';
        window.konturBootTimeout = setTimeout(() => {
          if (document.documentElement.dataset.motionBoot === 'preparing') {
            document.documentElement.dataset.motionBoot = 'fallback';
          }
        }, 5200);
      }
    `}} />
  </head><body>
    {children}
  </body></html>;
}
