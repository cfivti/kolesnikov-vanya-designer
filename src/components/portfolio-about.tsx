'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './portfolio-about.module.css';

type Contact = {
  label: string;
  copyLabel: string;
  value: string;
  href: string;
};

const contacts: Contact[] = [
  {
    label: 'Telegram',
    copyLabel: 'Скопировать имя в Telegram',
    value: '@kolesnikov_product',
    href: 'https://t.me/kolesnikov_product',
  },
  {
    label: 'Email',
    copyLabel: 'Скопировать адрес почты',
    value: 'kolesnikov.product@gmail.com',
    href: 'mailto:kolesnikov.product@gmail.com',
  },
];

type CopyFeedback = {
  label: string;
  message: string;
  announcement: string;
};

type PortfolioAboutProps = {
  headingId: string;
  portrait: ReactNode;
};

export default function PortfolioAbout({ headingId, portrait }: PortfolioAboutProps) {
  const [feedback, setFeedback] = useState<CopyFeedback | null>(null);
  const feedbackTimer = useRef<number | undefined>(undefined);
  const copyRequest = useRef(0);

  useEffect(() => () => {
    copyRequest.current += 1;
    window.clearTimeout(feedbackTimer.current);
  }, []);

  async function copyContact(contact: Contact) {
    const request = ++copyRequest.current;
    window.clearTimeout(feedbackTimer.current);
    setFeedback(null);

    let result: CopyFeedback;
    try {
      await navigator.clipboard.writeText(contact.value);
      result = { label: contact.label, message: 'Скопировано', announcement: `Скопировано: ${contact.value}` };
    } catch {
      result = { label: contact.label, message: 'Не удалось скопировать', announcement: `Не удалось скопировать. Контакт: ${contact.value}` };
    }

    if (request !== copyRequest.current) return;
    setFeedback(result);
    feedbackTimer.current = window.setTimeout(() => setFeedback(null), 2000);
  }

  return (
    <div className={styles.content}>
      <div className={styles.portrait}>{portrait}</div>

      <div className={styles.intro}>
        <h1 className={styles.title} id={headingId}>Колесников Ваня</h1>
        <p className={styles.subtitle}>Разработчик, продуктовый<br /> и графический дизайнер</p>
        <div className={styles.divider} aria-hidden="true"><div /></div>
        <p>Нравится создавать сервисы,<br /> находить проблемы и решать их.</p>
        <p>Самоучка в дизайне. Читаю книжки, занимаюсь, хожу на митапы и учусь красивому UI.</p>
      </div>

      <section className={styles.contacts} aria-labelledby={`${headingId}-contacts`}>
        <p className={styles.subtitle} id={`${headingId}-contacts`}>Контакты</p>
        <ul className={styles.contactList}>
          {contacts.map(contact => {
            const external = contact.href.startsWith('https://');
            return (
              <li className={styles.contactRow} key={contact.label}>
                <a
                  className={styles.contactLink}
                  href={contact.href}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                >
                  {contact.label}
                </a>
                <button
                  type="button"
                  className={styles.copyContact}
                  aria-label={contact.copyLabel}
                  data-copy-feedback={feedback?.label === contact.label ? feedback.message : undefined}
                  onClick={() => copyContact(contact)}
                >
                  <img src="./contact-copy.svg" alt="" />
                </button>
              </li>
            );
          })}
        </ul>
        <span className={styles.status} role="status">{feedback?.announcement}</span>
      </section>
    </div>
  );
}
