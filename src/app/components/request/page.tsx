"use client";

import * as React from "react";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Snackbar, { type SnackbarCloseReason } from "@mui/material/Snackbar";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";
import { dataRequest } from "@/app/lib/data-client";

export default function FormDialog() {
  const [open, setOpen] = React.useState(false);
  const [opensnackbar, setOpensnackbar] = React.useState(false);
  const [requestError, setRequestError] = React.useState(false);
  const [trick, settrick] = React.useState("");

  const handleClose = () => {
    settrick("");
    setOpen(false);
  };

  const handleClosesnackbar = (
    event: React.SyntheticEvent | Event,
    reason?: SnackbarCloseReason,
  ) => {
    if (reason !== "clickaway") setOpensnackbar(false);
  };

  const handleSubmit = async () => {
    const requestedTrick = trick.trim();
    if (!requestedTrick) return;
    setRequestError(false);
    try {
      await dataRequest("request", { trick: requestedTrick });
      handleClose();
      setOpensnackbar(true);
    } catch (cause) {
      console.error("Failed to submit tutorial request:", cause);
      setRequestError(true);
    }
  };

  const action = (
    <IconButton
      size="small"
      aria-label="Close notification"
      color="inherit"
      onClick={handleClosesnackbar}
    >
      <CloseIcon fontSize="small" />
    </IconButton>
  );

  return (
    <>
      <button
        className="request-trigger"
        type="button"
        onClick={() => {
          setRequestError(false);
          setOpen(true);
        }}
      >
        Request a tutorial
      </button>
      <Dialog
        className="requesttrick"
        open={open}
        onClose={handleClose}
        PaperProps={{
          component: "form",
          onSubmit: (event: React.FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            void handleSubmit();
          },
        }}
      >
        <DialogTitle>Request a tutorial</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Which trick would you like to see in a future tutorial?
          </DialogContentText>
          {requestError && (
            <DialogContentText role="alert">
              Unable to submit your request. Please try again.
            </DialogContentText>
          )}
          <TextField
            autoFocus
            required
            margin="dense"
            id="requested-trick"
            name="tutorial"
            label="Trick name"
            type="text"
            fullWidth
            variant="outlined"
            value={trick}
            onChange={(event) => settrick(event.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button className="button" type="button" onClick={handleClose}>
            Cancel
          </Button>
          <Button className="button button-primary" type="submit" disabled={!trick.trim()}>
            Submit request
          </Button>
        </DialogActions>
      </Dialog>
      <Snackbar
        open={opensnackbar}
        autoHideDuration={4000}
        onClose={handleClosesnackbar}
        message="Thanks for your suggestion."
        action={action}
      />
    </>
  );
}
