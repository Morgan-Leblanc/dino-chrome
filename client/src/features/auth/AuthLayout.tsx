import type { ReactNode } from 'react';
import { Link } from 'react-router';
import classes from './AuthLayout.module.css';

interface AuthLayoutProps {
  title: string;
  children: ReactNode;
  switchPrompt?: string;
  switchLabel?: string;
  switchTo?: string;
}

export const AuthLayout = ({ title, children, switchPrompt, switchLabel, switchTo }: AuthLayoutProps) => (
  <div className="forest">
    <main className={classes.main}>
      <p className="game-title" aria-hidden="true">Dino Game</p>
      <section className={`panel ${classes.card}`} aria-labelledby="auth-title">
        <h1 id="auth-title" className={`pixel-title ${classes.title}`}>
          {title}
        </h1>
        {children}
        {switchTo && (
          <p className={classes.switch}>
            {switchPrompt} <Link to={switchTo}>{switchLabel}</Link>
          </p>
        )}
      </section>
    </main>
  </div>
);
