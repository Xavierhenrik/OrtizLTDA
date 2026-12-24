import { Icon } from '@/components/icon';
import { faInstagram, faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import { faEnvelope, faLocationDot, faPhone } from '@fortawesome/free-solid-svg-icons';
import Image from 'next/image';
import { SITE } from '@/lib/site';

export function SiteFooter() {
  return (
    <footer>
      <div className="footer-content">
        <span>
          &copy; {new Date().getFullYear()} Ortiz Ltda - Tradição e Precisão em Construção de Madeira a mais
          de 45 anos
        </span>
        <div className="footer-info">
          <span>
            <Icon icon={faLocationDot} /> Atendemos toda a cidade de Lages e região
          </span>
          <span>
            <Icon icon={faPhone} /> {SITE.phone}
          </span>
          <span>
            <Icon icon={faEnvelope} /> <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          </span>
        </div>
        <div className="footer-social">
          <a
            href={SITE.instagram}
            aria-label="Instagram da Ortiz Ltda (abre em nova aba)"
            title="Instagram"
            target="_blank"
            rel="noreferrer"
          >
            <Icon icon={faInstagram} />
          </a>
          <a
            href={SITE.whatsapp}
            aria-label="WhatsApp da Ortiz Ltda (abre em nova aba)"
            title="WhatsApp"
            target="_blank"
            rel="noreferrer"
          >
            <Icon icon={faWhatsapp} />
          </a>
        </div>

        <div className="footer-credit" aria-label="Site desenvolvido por BX Tecnologia">
          <div className="footer-credit-inner">
            <span className="footer-credit-prefix">Soluções digitais por</span>
            <div className="footer-credit-brand">
              <span className="logo-mark">
                <Image
                  src="/bx-tecnologia-logo.png"
                  alt=""
                  width={1024}
                  height={611}
                  sizes="120px"
                  className="logo-img logo-img--bx-footer"
                />
              </span>
              <span className="footer-credit-name">BX Tecnologia</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
