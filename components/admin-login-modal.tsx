'use client';

import './admin-login.css';
import './admin-login-modal.css';

import { faDesktop } from '@fortawesome/free-solid-svg-icons';
import { AdminLoginForm } from '@/components/admin-login-form';
import { Icon } from '@/components/icon';
import { Modal } from '@/components/modal';

export function AdminLoginModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal
      labelledBy="admin-login-form-title"
      backdropClassName="admin-login-modal-root admin-login-modal-root--open"
      className="admin-login-modal-inner"
      onClose={onClose}
    >
      <button type="button" className="admin-login-modal-close" onClick={onClose} aria-label="Fechar">
        &times;
      </button>
      <div className="admin-login-modal-stack">
        <div className="admin-login-card-wrap">
          <div className="admin-login-card">
            <AdminLoginForm onSuccess={onClose} />
          </div>
        </div>
        <aside className="admin-login-modal-notice" role="status" aria-live="polite">
          <p className="admin-mobile-notice__text">
            <Icon icon={faDesktop} />
            <span>
              <strong>Experiência completa.</strong> Para revisar galerias e editar projetos com mais espaço
              na tela, recomendamos abrir o painel no computador ou em tablet.
            </span>
          </p>
        </aside>
      </div>
    </Modal>
  );
}
