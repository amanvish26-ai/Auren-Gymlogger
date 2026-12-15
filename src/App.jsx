import { useState } from 'react';
import AuthScreen from './components/AuthScreen.jsx';
import ProfileForm from './components/ProfileForm.jsx';
import GymApp from './GymApp.jsx';
import CustomCursor from './components/CustomCursor.jsx';
import SplashScreen from './components/SplashScreen.jsx';
import { currentUser, signOut, saveProfile } from './lib/auth.js';
import { Sparkles, UserCog } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState(() => currentUser());
  const [editing, setEditing] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  const persist = (next) => {
    saveProfile(user.username, next);
    setUser({ ...user, profile: next });
    setEditing(false);
  };

  return (
    <>
      <CustomCursor />
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}
      {!user ? (
        <AuthScreen onAuthed={setUser} />
      ) : !user.profile || editing ? (
        <div className="relative min-h-screen px-4 py-10">
          <div className="bg-grid-3d pointer-events-none fixed inset-0" />
          <div className="relative z-10 mx-auto w-full max-w-2xl animate-pop-in">
            <div className="surface-3d p-6 sm:p-8">
              <div className="mb-6 flex items-start justify-between gap-4 border-b border-slate-200 pb-5">
                <div className="flex items-center gap-3.5">
                  <div className="icon-3d animate-float h-12 w-12">
                    {user.profile ? <UserCog size={20} /> : <Sparkles size={20} />}
                  </div>
                  <div>
                    <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-blue-600">
                      AUREN · {user.username}
                    </span>
                    <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950">
                      {user.profile ? 'Update your profile' : 'Calibrate your AUREN profile'}
                    </h1>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Understand Your Evolution. Your metrics calibrate volume, macros, and AI physique coaching.
                    </p>
                  </div>
                </div>
                {!user.profile && (
                  <button
                    type="button"
                    onClick={() => { signOut(); setUser(null); }}
                    className="btn shrink-0"
                  >
                    Sign out
                  </button>
                )}
              </div>
              <ProfileForm
                initial={user.profile}
                onSave={persist}
                onCancel={user.profile ? () => setEditing(false) : undefined}
              />
            </div>
          </div>
        </div>
      ) : (
        <GymApp
          user={user}
          profile={user.profile}
          onUpdateProfile={persist}
          onEditProfile={() => setEditing(true)}
          onSignOut={() => {
            signOut();
            setUser(null);
          }}
        />
      )}
    </>
  );
}
