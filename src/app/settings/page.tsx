'use client'
import { Button } from '@mui/material'
import React, { useEffect, useState } from 'react'
import { getcontext } from '../context'
import { dataRequest, uploadProfileImage } from '../lib/data-client'
import type { Profile } from '../lib/data-types'
import Image from 'next/image'
import HighlightOffIcon from '@mui/icons-material/HighlightOff';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { signOut } from 'next-auth/react'
import AutohideSnackbar from '../components/snackbar'

let originalname = '', originalphotourl:string;
export default function Page() {
    const [profilepicture,setprofilepicture] = useState('')
   
    const[name,setname] = useState('')
    const {user,loading,setUser} = getcontext()
    const [file, setFile] = useState<File | null>(null);
    const [opendialog, setOpen] = React.useState(false);
    const [opened,setopened] = useState(false)
    const [error, setError] = useState(false)
    const updateopen = ()=>{setopened(true)
    }
      const handleClickOpen = () => {
        setOpen(true);
        
      };
    
      const handleClosedialog = () => {
        setOpen(false);
      };
    

    useEffect(()=>{
        let active = true;
        if (!loading && user)
        {
            setname(user.name)
            originalname = user.name
            if (user.photoname === 'private-avatar-v1') {
                dataRequest<{ url: string }>('storage-avatar').then(({ url }) => {
                    if (active) {
                        setprofilepicture(url)
                        originalphotourl = url
                    }
                }).catch((cause) => {
                    console.error('Failed to load profile picture:', cause)
                    if (active) setError(true)
                })
            } else {
                setprofilepicture(user.photourl)
                originalphotourl = user.photourl
            }
        }
        return () => { active = false }
    },[user,loading])

   
if (loading) {
  return <div>Loading user...</div>;
}

// Handle no user
if (!user || !user.id) {
  return <div>Please sign in to view this content.</div>;
}

const handleupload = async (file:File)=>{
    const { profile } = await uploadProfileImage<{ profile: Profile }>(file);
    setUser(profile);
    const { url } = await dataRequest<{ url: string }>('storage-avatar');
    setprofilepicture(url);
    originalphotourl = url;
    setFile(null);

}

  return (
    <main className="page-shell">
      <header className="page-heading">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-deck">Manage your profile details and picture.</p>
        </div>
      </header>
      {error && (
        <p className="error-message" role="alert">
          Unable to save changes. Images must be PNG, JPEG, GIF, or WebP and at most 2 MB.
        </p>
      )}
      <div className="settings-layout">
        <form
          className="settings-form"
          onSubmit={async (event) => {
            event.preventDefault();
            setError(false);
            let changed = false;
            try {
              if (name.trim() && name !== originalname) {
                const { profile } = await dataRequest<{ profile: Profile }>("profile-update", { name: name.trim() });
                setUser(profile);
                originalname = profile.name;
                setname(profile.name);
                changed = true;
              }
              if (file) {
                await handleupload(file);
                changed = true;
              }
              if (changed) updateopen();
            } catch (cause) {
              console.error("Failed to save settings:", cause);
              setError(true);
            }
          }}
        >
          <div className="settings-profile">
            <div className="profile-picture">
              {profilepicture && (
                <Image
                  unoptimized
                  src={profilepicture}
                  width={92}
                  height={92}
                  alt="Profile picture preview"
                />
              )}
            </div>
            {profilepicture && (
              <Button
                className="button button-small"
                type="button"
                onClick={async () => {
                  try {
                    const { profile } = await dataRequest<{ profile: Profile }>("storage-remove-avatar");
                    setUser(profile);
                  } catch (cause) {
                    console.error("Failed to remove picture:", cause);
                    setError(true);
                  }
                }}
              >
                <HighlightOffIcon /> Remove picture
              </Button>
            )}
          </div>
          <div className="settings-field">
            <label className="field-label" htmlFor="display-name">Display name</label>
            <input
              className="field"
              id="display-name"
              type="text"
              value={name}
              onChange={(event) => setname(event.target.value)}
              required
            />
          </div>
          <div className="settings-field">
            <label className="field-label" htmlFor="profile-picture">Update my picture</label>
            <input
              className="field"
              id="profile-picture"
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp"
              onChange={(event) => {
                const nextFile = event.target.files?.[0];
                if (nextFile) {
                  setFile(nextFile);
                  setprofilepicture(URL.createObjectURL(nextFile));
                }
              }}
            />
          </div>
          <div className="settings-actions">
            <Button className="button button-primary" type="submit">Save changes</Button>
            <Button
              className="button"
              type="button"
              onClick={() => {
                setname(originalname);
                setFile(null);
                setprofilepicture(originalphotourl || "");
              }}
            >
              Cancel
            </Button>
            <AutohideSnackbar
              opened={opened}
              onClose={() => setopened(false)}
              severity="success"
              autoHideDuration={5000}
              notif="Changes made successfully"
            />
          </div>
        </form>

        <aside className="danger-zone">
          <h2>Profile</h2>
          <p>Deleting your profile removes its saved progress and signs you out.</p>
          <Button className="button danger-button" onClick={handleClickOpen}>
            Delete my profile
          </Button>
        </aside>
      </div>
      <Dialog
        open={opendialog}
        onClose={handleClosedialog}
        aria-labelledby="delete-account-title"
        aria-describedby="delete-account-description"
      >
        <DialogTitle id="delete-account-title">Delete your profile?</DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-account-description">
            This will delete your profile and saved progress, and sign you out. Your Google account will not be deleted.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button className="button" onClick={handleClosedialog}>Cancel</Button>
          <Button
            className="button button-primary"
            onClick={async () => {
              try {
                handleClosedialog();
                await dataRequest("profile-delete");
                await signOut({ redirectTo: "/login" });
              } catch (cause) {
                console.error("Failed to delete profile:", cause);
                setError(true);
              }
            }}
          >
            Delete profile
          </Button>
        </DialogActions>
      </Dialog>
    </main>
  );
}
