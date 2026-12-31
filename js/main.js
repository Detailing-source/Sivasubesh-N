(function () {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".site-nav");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.focus();
      }
    });
  }

  const form = document.querySelector("#enquiry-form");
  const status = document.querySelector("#form-status");
  if (!form || !status) return;

  function showStatus(message, kind) {
    status.hidden = false;
    status.textContent = message;
    status.dataset.kind = kind;
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const honeypot = form.querySelector('[name="company_website"]');
    if (honeypot && honeypot.value.trim() !== "") {
      form.reset();
      showStatus("Thank you. Your enquiry has been sent.", "ok");
      return;
    }

    const accessKey = form.access_key.value.trim();
    if (!accessKey) {
      showStatus("The enquiry form is not connected yet. Please try again later.", "error");
      return;
    }

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    showStatus("Sending…", "pending");

    const payload = {
      access_key: accessKey,
      subject: form.subject.value,
      from_name: "Absolute Engineering Services website",
      name: form.name.value.trim(),
      company: form.company.value.trim(),
      email: form.email.value.trim(),
      country: form.country.value,
      message: form.message.value.trim(),
    };

    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error("submit failed");
      }
      form.reset();
      showStatus("Thank you. Your enquiry has been sent.", "ok");
    } catch (error) {
      showStatus("Sorry, the enquiry could not be sent. Please try again.", "error");
    } finally {
      button.disabled = false;
    }
  });
})();
