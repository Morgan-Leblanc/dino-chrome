import { useEffect, useState, type ComponentType } from 'react';
import '@fontsource/roboto/latin-500.css';
import { authService, type SocialProvider } from './authService';
import { DiscordLogo, GoogleLogo } from './BrandLogos';
import { startSocialSignIn } from './oauth';
import classes from './SocialButtons.module.css';

const PROVIDERS: Record<SocialProvider, { label: string; Logo: ComponentType }> = {
  google: { label: 'Continuer avec Google', Logo: GoogleLogo },
  discord: { label: 'Continuer avec Discord', Logo: DiscordLogo }
};

/**
 * "Continuer avec Google / Discord", only for the providers the API reports as enabled.
 * Renders nothing while loading, when none is enabled or when the API is unreachable.
 */
export const SocialButtons = () => {
  const [providers, setProviders] = useState<SocialProvider[]>([]);
  const [pending, setPending] = useState<SocialProvider | null>(null);

  useEffect(() => {
    let active = true;
    authService
      .getProviders()
      .then((list) => active && setProviders(list))
      .catch(() => {
        // No social sign-in: the account name form is still there.
      });
    return () => {
      active = false;
    };
  }, []);

  if (providers.length === 0) return null;

  const handleClick = (provider: SocialProvider) => {
    setPending(provider);
    startSocialSignIn(provider).catch(() => setPending(null));
  };

  return (
    <>
      <div className={classes.group}>
        {providers.map((provider) => {
          const { label, Logo } = PROVIDERS[provider];
          return (
            <button
              key={provider}
              type="button"
              className={`${classes.button} ${classes[provider]}`}
              onClick={() => handleClick(provider)}
              disabled={pending !== null}
              aria-busy={pending === provider}
            >
              <span className={classes.logo}>
                <Logo />
              </span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>
      <p className={classes.divider}>ou</p>
    </>
  );
};
