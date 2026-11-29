import React from 'react';
import { Dialog } from '../ui/Dialog';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children
}) => {
  return (
    <Dialog isOpen={isOpen} onClose={onClose} title={title} subtitle={subtitle}>
      {children}
    </Dialog>
  );
};
