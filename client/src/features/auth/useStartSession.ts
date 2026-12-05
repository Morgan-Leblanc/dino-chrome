import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { setToken } from '../../lib/api';
import { useAppDispatch } from '../../store/hooks';
import { sessionStarted } from '../../store/userSlice';
import type { AuthSession } from './authService';

/** Stores a fresh session (token + user) and opens the launcher. */
export const useStartSession = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  return useCallback(
    ({ token, user }: AuthSession) => {
      setToken(token);
      dispatch(sessionStarted({ id: user.id, accountName: user.accountName, username: user.username, token }));
      navigate('/launcher', { replace: true });
    },
    [dispatch, navigate]
  );
};
