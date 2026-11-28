/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CloudAuthModal } from './components/CloudAuthModal';
import { DailyWorkspace, SyncStatus } from './components/DailyWorkspace';
import { PinLockModal } from './components/PinLockModal';
import { RegistrationScreen } from './components/RegistrationScreen';
import { RestoreBackupModal } from './components/RestoreBackupModal';
import { SplashScreen } from './components/SplashScreen';
import { SuccessModal } from './components/SuccessModal';
import {
  clearVaultStorage,
  createVaultFromProfile,
  loadVaultFromStorage,
  saveVaultToStorage,
} from './data/seedData';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  fetchVaultFromSupabase,
  pushVaultToSupabase,
  signInPlanitAccount,
  signOutPlanitAccount,
  signUpPlanitAccount,
  syncFocusStats,
  syncHabitUpsert,
  syncTaskDelete,
  syncTaskUpsert,
} from './services/supabaseSync';
import { AppView, PlanitVaultData, UserProfile } from './types/planit';

export default function App() {
  const [vault, setVault] = useState<PlanitVaultData | null>(() => loadVaultFromStorage());
  const [view, setView] = useState<AppView>(() => (loadVaultFromStorage() ? 'workspace' : 'splash'));
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showRestoreModal, setShowRestoreModal] = useState(false);
  const [showCloudAuthModal, setShowCloudAuthModal] = useState(false);
  const [cloudAuthMode, setCloudAuthMode] = useState<'signin' | 'signup'>('signin');
  const [isLocked, setIsLocked] = useState(false);

  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isSupabaseConfigured ? 'idle' : 'offline'
  );
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const vaultRef = useRef<PlanitVaultData | null>(vault);
  vaultRef.current = vault;

  useEffect(() => {
    if (vault) {
      saveVaultToStorage(vault);
    }
  }, [vault]);

  const loadOrSeedCloudVault = useCallback(async (user: User) => {
    setSyncStatus('syncing');
    const localPin = vaultRef.current?.profile.pin || '2025';
    const { vault: remoteVault, schemaMissing, error } = await fetchVaultFromSupabase(
      user.id,
      localPin
    );

    if (schemaMissing) {
      setSyncStatus('schema_missing');
      setSyncMessage(
        'Ejecuta el script supabase/schema.sql en el SQL Editor de tu proyecto Supabase para habilitar las tablas.'
      );
      return;
    }

    if (error) {
      setSyncStatus('error');
      setSyncMessage(error);
      return;
    }

    if (remoteVault) {
      setVault(remoteVault);
      saveVaultToStorage(remoteVault);
      setView('workspace');
      setSyncStatus('synced');
      setSyncMessage(null);
    } else if (vaultRef.current) {
      const pushRes = await pushVaultToSupabase(user.id, vaultRef.current);
      if (pushRes.schemaMissing) {
        setSyncStatus('schema_missing');
        setSyncMessage(pushRes.errorMessage || null);
      } else if (!pushRes.ok) {
        setSyncStatus('error');
        setSyncMessage(pushRes.errorMessage || null);
      } else {
        setSyncStatus('synced');
        setSyncMessage(null);
      }
    } else {
      setSyncStatus('synced');
      setSyncMessage(null);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user ?? null;
      setSupabaseUser(user);
      if (user) {
        void loadOrSeedCloudVault(user);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setSupabaseUser(user);
      if (!user) {
        setSyncStatus(isSupabaseConfigured ? 'idle' : 'offline');
        setSyncMessage(null);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [loadOrSeedCloudVault]);

  const handleSplashComplete = useCallback(() => {
    setView((current) => (current === 'splash' ? 'registration' : current));
  }, []);

  const handleReplaySplash = useCallback(() => {
    setShowSuccessModal(false);
    setView('splash');
  }, []);

  const handleProfileSubmit = async (
    profile: UserProfile,
    cloudPassword?: string
  ): Promise<string | null> => {
    const nextVault: PlanitVaultData = vault
      ? {
          ...vault,
          profile,
        }
      : createVaultFromProfile(profile);

    if (cloudPassword && profile.alias) {
      const signUpRes = await signUpPlanitAccount(profile.alias, cloudPassword, profile);
      if (signUpRes.error) {
        return signUpRes.error;
      }

      setVault(nextVault);
      saveVaultToStorage(nextVault);

      if (signUpRes.needsEmailConfirmation) {
        setSyncStatus('idle');
        setSyncMessage(
          'Revisa tu correo para confirmar tu cuenta de Supabase y luego inicia sesión.'
        );
      } else if (signUpRes.userId) {
        setSyncStatus('syncing');
        const pushRes = await pushVaultToSupabase(signUpRes.userId, nextVault);
        if (pushRes.schemaMissing) {
          setSyncStatus('schema_missing');
          setSyncMessage(pushRes.errorMessage || null);
        } else if (!pushRes.ok) {
          setSyncStatus('error');
          setSyncMessage(pushRes.errorMessage || null);
        } else {
          setSyncStatus('synced');
          setSyncMessage(null);
        }
      }

      setShowSuccessModal(true);
      return null;
    }

    setVault(nextVault);
    saveVaultToStorage(nextVault);

    if (supabaseUser) {
      setSyncStatus('syncing');
      const pushRes = await pushVaultToSupabase(supabaseUser.id, nextVault);
      setSyncStatus(pushRes.ok ? 'synced' : pushRes.schemaMissing ? 'schema_missing' : 'error');
      setSyncMessage(pushRes.errorMessage || null);
    }

    setShowSuccessModal(true);
    return null;
  };

  const handleVaultUpdate = useCallback(
    (next: PlanitVaultData) => {
      const prev = vaultRef.current;
      setVault(next);
      saveVaultToStorage(next);

      if (!supabaseUser || !prev) return;

      void (async () => {
        setSyncStatus('syncing');
        let lastErr: string | null = null;
        let missingSchema = false;

        // Sync deleted tasks
        const nextTaskIds = new Set(next.tasks.map((t) => t.id));
        for (const oldTask of prev.tasks) {
          if (!nextTaskIds.has(oldTask.id)) {
            const res = await syncTaskDelete(supabaseUser.id, oldTask.id);
            if (res.schemaMissing) missingSchema = true;
            if (!res.ok && res.errorMessage) lastErr = res.errorMessage;
          }
        }

        // Sync created or modified tasks
        const prevTaskMap = new Map(prev.tasks.map((t) => [t.id, t]));
        for (const task of next.tasks) {
          const old = prevTaskMap.get(task.id);
          if (!old || JSON.stringify(old) !== JSON.stringify(task)) {
            const res = await syncTaskUpsert(supabaseUser.id, task);
            if (res.schemaMissing) missingSchema = true;
            if (!res.ok && res.errorMessage) lastErr = res.errorMessage;
          }
        }

        // Sync created or modified habits
        const prevHabitMap = new Map(prev.habits.map((h) => [h.id, h]));
        for (const habit of next.habits) {
          const old = prevHabitMap.get(habit.id);
          if (!old || JSON.stringify(old) !== JSON.stringify(habit)) {
            const res = await syncHabitUpsert(supabaseUser.id, habit);
            if (res.schemaMissing) missingSchema = true;
            if (!res.ok && res.errorMessage) lastErr = res.errorMessage;
          }
        }

        // Sync focus stats
        if (
          prev.focusMinutesTotal !== next.focusMinutesTotal ||
          prev.focusSessionsCompleted !== next.focusSessionsCompleted
        ) {
          const res = await syncFocusStats(
            supabaseUser.id,
            next.focusMinutesTotal,
            next.focusSessionsCompleted
          );
          if (res.schemaMissing) missingSchema = true;
          if (!res.ok && res.errorMessage) lastErr = res.errorMessage;
        }

        if (missingSchema) {
          setSyncStatus('schema_missing');
          setSyncMessage(
            'Ejecuta el script supabase/schema.sql en el SQL Editor de tu proyecto Supabase para guardar cambios en la nube.'
          );
        } else if (lastErr) {
          setSyncStatus('error');
          setSyncMessage(lastErr);
        } else {
          setSyncStatus('synced');
          setSyncMessage(null);
        }
      })();
    },
    [supabaseUser]
  );

  const handleSyncNow = async () => {
    if (!supabaseUser || !vault) return;
    setSyncStatus('syncing');
    const pushRes = await pushVaultToSupabase(supabaseUser.id, vault);
    if (pushRes.schemaMissing) {
      setSyncStatus('schema_missing');
      setSyncMessage(
        'Ejecuta el script supabase/schema.sql en el SQL Editor de tu proyecto Supabase para habilitar las tablas.'
      );
    } else if (!pushRes.ok) {
      setSyncStatus('error');
      setSyncMessage(pushRes.errorMessage || 'No se pudo sincronizar.');
    } else {
      setSyncStatus('synced');
      setSyncMessage('Sincronización completada correctamente.');
    }
  };

  const handleCloudAuthenticate = async (
    mode: 'signin' | 'signup',
    email: string,
    password: string
  ): Promise<{ error?: string; info?: string }> => {
    if (mode === 'signin') {
      const res = await signInPlanitAccount(email, password);
      if (res.error) return { error: res.error };
      if (res.userId && supabase) {
        const { data } = await supabase.auth.getUser();
        if (data.user) {
          await loadOrSeedCloudVault(data.user);
        }
      }
      return {};
    }

    const baseProfile: UserProfile =
      vault?.profile || {
        name: email.split('@')[0] || 'Viajero/a',
        alias: email,
        avatar: '🌱',
        pin: '2025',
        biometricEnabled: false,
        goal: 'studies',
        routine: 'morning',
        isGuest: false,
        createdAt: new Date().toISOString(),
      };

    const nextVault = vault
      ? { ...vault, profile: { ...vault.profile, alias: email } }
      : createVaultFromProfile({ ...baseProfile, alias: email });

    const signUpRes = await signUpPlanitAccount(email, password, nextVault.profile);
    if (signUpRes.error) return { error: signUpRes.error };

    setVault(nextVault);
    saveVaultToStorage(nextVault);

    if (signUpRes.needsEmailConfirmation) {
      return {
        info: 'Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.',
      };
    }

    if (signUpRes.userId) {
      const pushRes = await pushVaultToSupabase(signUpRes.userId, nextVault);
      if (pushRes.schemaMissing) {
        setSyncStatus('schema_missing');
        setSyncMessage(pushRes.errorMessage || null);
      } else if (pushRes.ok) {
        setSyncStatus('synced');
        setSyncMessage(null);
      }
      setView('workspace');
    }

    return {};
  };

  const handleSignOutCloud = async () => {
    await signOutPlanitAccount();
    setSupabaseUser(null);
    setSyncStatus(isSupabaseConfigured ? 'idle' : 'offline');
    setSyncMessage(null);
  };

  const handleEnterWorkspace = () => {
    setShowSuccessModal(false);
    setView('workspace');
  };

  const handleRestoreVault = (restored: PlanitVaultData) => {
    setVault(restored);
    saveVaultToStorage(restored);
    setShowRestoreModal(false);
    setShowSuccessModal(true);
  };

  const handleResetVault = async () => {
    await signOutPlanitAccount();
    clearVaultStorage();
    setSupabaseUser(null);
    setVault(null);
    setIsLocked(false);
    setSyncMessage(null);
    setView('splash');
  };

  return (
    <div className="min-h-screen bg-[#fcf8ff] text-[#191932]">
      {/* Layer 1: Splash Screen */}
      <SplashScreen isVisible={view === 'splash'} onComplete={handleSplashComplete} />

      {/* Layer 2: First-Time Setup / Registration */}
      {view !== 'workspace' && (
        <RegistrationScreen
          isVisible={view === 'registration'}
          initialProfile={vault?.profile}
          onReplaySplash={handleReplaySplash}
          onSubmitProfile={handleProfileSubmit}
          onOpenRestoreModal={() => setShowRestoreModal(true)}
          onOpenCloudSignIn={() => {
            setCloudAuthMode('signin');
            setShowCloudAuthModal(true);
          }}
        />
      )}

      {/* Layer 3: Daily Agenda Workspace */}
      {view === 'workspace' && vault && (
        <DailyWorkspace
          vault={vault}
          supabaseEmail={supabaseUser?.email ?? null}
          syncStatus={syncStatus}
          syncMessage={syncMessage}
          onUpdateVault={handleVaultUpdate}
          onSyncNow={handleSyncNow}
          onOpenCloudAuth={() => {
            setCloudAuthMode(vault.profile.alias ? 'signup' : 'signin');
            setShowCloudAuthModal(true);
          }}
          onSignOutCloud={handleSignOutCloud}
          onLockVault={() => setIsLocked(true)}
          onReplayTransition={handleReplaySplash}
          onEditProfile={() => setView('registration')}
          onResetVault={handleResetVault}
        />
      )}

      {/* Confirmation Modal */}
      <SuccessModal
        isOpen={showSuccessModal}
        userName={vault?.profile.name || 'Viajero/a'}
        onEnterWorkspace={handleEnterWorkspace}
      />

      {/* Restore Local Backup Modal */}
      <RestoreBackupModal
        isOpen={showRestoreModal}
        onClose={() => setShowRestoreModal(false)}
        onRestore={handleRestoreVault}
      />

      {/* Cloud Auth Modal */}
      <CloudAuthModal
        isOpen={showCloudAuthModal}
        initialMode={cloudAuthMode}
        defaultEmail={vault?.profile.alias || ''}
        onClose={() => setShowCloudAuthModal(false)}
        onAuthenticate={handleCloudAuthenticate}
      />

      {/* Local PIN Lock Overlay */}
      {vault && (
        <PinLockModal
          isLocked={isLocked}
          profile={vault.profile}
          onUnlock={() => setIsLocked(false)}
        />
      )}
    </div>
  );
}
