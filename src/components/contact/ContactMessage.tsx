import HCaptcha from "@hcaptcha/react-hcaptcha";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { CONTACT_EMAIL, CONTACT_FORM_KEY } from "../../content/contact";
import "./contactMessage.css";

const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";
// Web3Forms provides this public site key and verifies the token on submission.
const WEB3FORMS_CAPTCHA_KEY = "50b2fe65-b00b-4b9e-ad62-3ba471098be2";
const MESSAGE_SUBJECT = "[Portfolio] New message";
const SEND_TIMEOUT_MS = 15_000;
const MESSAGE_MAX_LENGTH = 3000;

type SubmissionStatus = "idle" | "invalid" | "sending" | "sent" | "error";

interface StatusLine {
  text: string;
  tone: "muted" | "ready" | "error";
}

/** The terminal status line under the form: what the sender should do next. */
const getStatusLine = (
  status: SubmissionStatus,
  captchaError: boolean,
  isVerified: boolean,
): StatusLine => {
  if (captchaError) return { text: "verification failed. try again.", tone: "error" };
  if (status === "invalid") return { text: "name and message are required.", tone: "error" };
  if (status === "error") return { text: "couldn't send. verify again and retry.", tone: "error" };
  if (status === "sending") return { text: "sending...", tone: "muted" };
  if (isVerified) return { text: "ready to send.", tone: "ready" };
  return { text: "verify you're human to send.", tone: "muted" };
};

interface ContactMessagePanelProps {
  accessKey: string;
  onClose?: () => void;
}

function ContactMessagePanel({ accessKey, onClose }: ContactMessagePanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const captchaRef = useRef<HCaptcha>(null);
  const titleId = useId();
  const challengeId = useId().replace(/:/g, "");
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaError, setCaptchaError] = useState(false);
  const [status, setStatus] = useState<SubmissionStatus>("idle");
  const [messageLength, setMessageLength] = useState(0);
  const isSending = status === "sending";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!captchaToken || isSending) return;

    const body = new FormData(event.currentTarget);
    const name = String(body.get("name") ?? "").trim();
    const message = String(body.get("message") ?? "").trim();
    if (!name || !message) {
      setStatus("invalid");
      return;
    }

    body.set("name", name);
    body.set("message", message);
    body.set("access_key", accessKey);
    body.set("subject", MESSAGE_SUBJECT);
    body.set("h-captcha-response", captchaToken);

    setStatus("sending");
    try {
      const response = await fetch(WEB3FORMS_ENDPOINT, {
        method: "POST",
        headers: { Accept: "application/json" },
        body,
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      });
      const result: { success?: boolean } | null = await response.json();
      if (response.ok && result?.success === true) {
        setStatus("sent");
        return;
      }
    } catch {
      // Network errors use the same retry path as service errors.
    }
    setStatus("error");
    setCaptchaToken("");
    captchaRef.current?.resetCaptcha();
  }

  const statusLine = getStatusLine(status, captchaError, captchaToken !== "");

  const content = (
    <>
      <div className="term-readout-bar">
        <i aria-hidden="true" />
        <i aria-hidden="true" />
        <i aria-hidden="true" />
        <span aria-hidden="true">~/contact/new-message</span>
        {onClose && (
          <button
            type="button"
            className="contact-message-close"
            disabled={isSending}
            onClick={() => dialogRef.current?.close()}
          >
            [esc] close
          </button>
        )}
      </div>

      <div className="contact-message-body">
        <p className="term-readout-command" aria-hidden="true">
          <span>message --to randy</span>
        </p>
        <h2 id={titleId} className="contact-message-title">
          {status === "sent" ? "Message sent." : "Send a message"}
        </h2>

        {status === "sent" ? (
          <div className="contact-message-sent" role="status">
            <p>
              <span className="term-readout-ok">delivered</span> Thanks for reaching
              out. I&apos;ll get back to you soon.
            </p>
            {onClose && (
              <button
                type="button"
                className="contact-message-send"
                onClick={() => dialogRef.current?.close()}
              >
                ▸ Back to the game
              </button>
            )}
          </div>
        ) : (
          <form className="contact-message-form" onSubmit={sendMessage} aria-busy={isSending}>
            <fieldset disabled={isSending}>
              <label className="contact-message-field">
                <span>name</span>
                <input name="name" autoComplete="name" maxLength={100} required />
              </label>
              <label className="contact-message-field">
                <span>email</span>
                <input name="email" type="email" autoComplete="email" maxLength={254} required />
              </label>
              <label className="contact-message-field contact-message-field-wide">
                <span>
                  message
                  <em aria-hidden="true">
                    {messageLength}/{MESSAGE_MAX_LENGTH}
                  </em>
                </span>
                <textarea
                  name="message"
                  rows={4}
                  maxLength={MESSAGE_MAX_LENGTH}
                  required
                  onChange={(event) => setMessageLength(event.currentTarget.value.length)}
                />
              </label>
            </fieldset>

            <div className="contact-message-actions">
              <HCaptcha
                ref={captchaRef}
                sitekey={WEB3FORMS_CAPTCHA_KEY}
                reCaptchaCompat={false}
                theme="dark"
                challenge-container={challengeId}
                onVerify={(token) => {
                  setCaptchaToken(token);
                  setCaptchaError(false);
                }}
                onExpire={() => setCaptchaToken("")}
                onError={() => {
                  setCaptchaToken("");
                  setCaptchaError(true);
                }}
              />
              <button
                type="submit"
                className="contact-message-send"
                disabled={!captchaToken || isSending}
              >
                {isSending ? "Sending…" : "▸ Send"}
              </button>
            </div>
            <div id={challengeId} className="contact-message-challenge" />

            <p
              className="contact-message-status"
              data-tone={statusLine.tone}
              role={statusLine.tone === "error" ? "alert" : "status"}
            >
              {statusLine.text}
            </p>
          </form>
        )}
      </div>
    </>
  );

  if (!onClose) {
    return (
      <section
        className="term-readout contact-message contact-message-reward"
        aria-labelledby={titleId}
      >
        {content}
      </section>
    );
  }

  return (
    <dialog
      ref={dialogRef}
      className="term-readout contact-message contact-message-dialog"
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        if (isSending) event.preventDefault();
      }}
      onKeyDown={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
    >
      {content}
    </dialog>
  );
}

/** Reveals the contact form in the court after the first basket. */
export function ContactMessageReward() {
  if (CONTACT_FORM_KEY) return <ContactMessagePanel accessKey={CONTACT_FORM_KEY} />;

  return (
    <div className="term-readout contact-message contact-message-reward">
      <div className="term-readout-bar" aria-hidden="true">
        <i />
        <i />
        <i />
        <span>~/contact/new-message</span>
      </div>
      <div className="contact-message-body">
        <h2 className="contact-message-title">Send a message</h2>
        <a className="contact-message-send" href={`mailto:${CONTACT_EMAIL}`}>
          ▸ Email me
        </a>
      </div>
    </div>
  );
}

/** Opens the same contact form from the desktop and mobile scoreboards. */
export default function ContactMessage({ accessKey }: { accessKey: string }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="scoreboard-action contact-message-trigger"
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      >
        Send a message
      </button>
      {isOpen && createPortal(
        <ContactMessagePanel accessKey={accessKey} onClose={() => setIsOpen(false)} />,
        document.body,
      )}
    </>
  );
}
