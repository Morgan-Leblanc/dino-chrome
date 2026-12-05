import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from './index';

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

export const selectUser = (state: RootState) => state.user;
export const selectIsLoggedIn = (state: RootState) => Boolean(state.user.token);
export const selectNeedsProfile = (state: RootState) => Boolean(state.user.token && state.user.needsProfile);
