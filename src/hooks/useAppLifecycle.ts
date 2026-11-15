import { useEffect } from 'react';
import { AppState } from 'react-native';

import { syncTimerProjections } from '@/services/timerProjection';
import { useAppStore } from '@/store/appStore';
import { toUserMessage } from '@/utils/errors';

export function useAppLifecycle(): void {
  const refreshActive = useAppStore((state) => state.refreshActive);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void Promise.all([refreshActive(), syncTimerProjections()]).catch((error) => {
          useAppStore.getState().setError(toUserMessage(error));
        });
      }
    });
    return () => subscription.remove();
  }, [refreshActive]);
}
