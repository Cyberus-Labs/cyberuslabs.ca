// Kehra "Email us" intake form.
//
// Messages are sent through Web3Forms (web3forms.com) and arrive in the inbox that
// the access key was registered with. The access key is public by design: it can
// only send to that inbox, so it is safe to keep in the page.
//
// If FORM_ENDPOINT is ever cleared, the form falls back to opening the visitor's
// email app with a message to CONTACT_EMAIL, already filled in from their answers.
const FORM_ENDPOINT = "https://api.web3forms.com/submit";
const WEB3FORMS_ACCESS_KEY = "030ba668-3347-4bc2-bee0-abcb9fdaf653";
const CONTACT_EMAIL = "contact@cyberuslabs.ca";

{
  const form = document.querySelector("[data-contact-form]");
  const statusEl = document.querySelector("[data-form-status]");
  const submitButton = document.querySelector("[data-submit]");

  const setStatus = (message, kind) => {
    statusEl.textContent = message;
    statusEl.className = `form-status${kind ? ` is-${kind}` : ""}`;
  };

  const setError = (field, message) => {
    const errorEl = form.querySelector(`[data-error-for="${field.id}"]`);
    if (message) {
      field.setAttribute("aria-invalid", "true");
      field.setAttribute("aria-describedby", `${field.id}-error`);
      if (errorEl) {
        errorEl.id = `${field.id}-error`;
        errorEl.textContent = message;
      }
    } else {
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
      if (errorEl) {
        errorEl.textContent = "";
      }
    }
  };

  const validate = () => {
    const checks = [
      [form.elements.name, (v) => (v ? "" : "Please enter your name.")],
      [
        form.elements.email,
        (v) => (!v ? "Please enter your email." : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "" : "That email doesn't look quite right."),
      ],
      [form.elements.message, (v) => (v ? "" : "Please add a short message.")],
    ];

    let firstInvalid = null;
    checks.forEach(([field, rule]) => {
      const message = rule(field.value.trim());
      setError(field, message);
      if (message && !firstInvalid) {
        firstInvalid = field;
      }
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return false;
    }
    return true;
  };

  const collect = () => {
    const data = new FormData(form);
    return {
      name: (data.get("name") || "").trim(),
      email: (data.get("email") || "").trim(),
      company: (data.get("company") || "").trim(),
      role: (data.get("role") || "").trim(),
      team_size: data.get("team_size") || "",
      reason: data.get("reason") || "",
      platforms: data.getAll("platforms").join(", "),
      message: (data.get("message") || "").trim(),
    };
  };

  const openEmailApp = (entry) => {
    const details = [
      `Name: ${entry.name}`,
      `Email: ${entry.email}`,
      entry.company && `Studio or company: ${entry.company}`,
      entry.role && `Role: ${entry.role}`,
      entry.team_size && `QA team size: ${entry.team_size}`,
      entry.platforms && `Platforms: ${entry.platforms}`,
    ].filter(Boolean);
    const body = `${entry.message}\n\n---\n${details.join("\n")}`;

    const subject = `Kehra: ${entry.reason || "Enquiry"} (${entry.company || entry.name})`;
    const href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = href;
    setStatus(
      `Your email app should open with your message ready to send. If nothing happens, email us at ${CONTACT_EMAIL}.`,
      "success"
    );
  };

  const sendToEndpoint = async (entry) => {
    submitButton.disabled = true;
    submitButton.textContent = "Sending…";
    setStatus("", "");

    try {
      const response = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: `Kehra: ${entry.reason || "Enquiry"} (${entry.company || entry.name})`,
          from_name: "Kehra website",
          ...entry,
        }),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success === false) {
        throw new Error(result.message || `HTTP ${response.status}`);
      }

      form.reset();
      setStatus("Thanks, your message is on its way. We'll be in touch soon.", "success");
    } catch (error) {
      setStatus(`Sorry, that didn't send. Please try again, or email us at ${CONTACT_EMAIL}.`, "error");
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Send message";
    }
  };

  if (form) {
    // Arriving from the pricing page (?plan=Pro etc.): set the topic and start the message.
    const plan = new URLSearchParams(window.location.search).get("plan");
    if (["Free", "Pro", "Enterprise"].includes(plan)) {
      form.elements.reason.value = "Pricing and seats";
      if (!form.elements.message.value) {
        form.elements.message.value = `I'm interested in the Kehra ${plan} plan.`;
      }
    }

    // Clear a field's error as soon as the visitor fixes it.
    form.addEventListener("input", (event) => {
      if (event.target.getAttribute("aria-invalid") === "true" && event.target.value.trim()) {
        setError(event.target, "");
      }
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      // Bots tend to fill the hidden field; quietly drop those.
      if (form.elements.website.value) {
        return;
      }

      if (!validate()) {
        setStatus("", "");
        return;
      }

      const entry = collect();
      if (FORM_ENDPOINT) {
        sendToEndpoint(entry);
      } else {
        openEmailApp(entry);
      }
    });
  }
}
