import { useEffect, useMemo, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { useAuth } from "../auth/useAuth";
import { getAccessToken } from "../auth/session";

const SERVICES = [
  { label: "Individual Tax Consultation", short: "Tax Consultation" },
  { label: "Tax Return Preparation", short: "Return Preparation" },
  { label: "Tax Planning and Advisory", short: "Planning" },
  { label: "Income Tax Compliance", short: "Compliance" },
  { label: "Review of Tax Assessments", short: "Assessments" },
];

const MAX_ABOUT = 300;

type AdvisorProfile = {
  full_name: string | null;
  email: string;
  phone: string | null;
  nic: string | null;
  registration_number: string | null;
  qualifications: string | null;
  experience_years: number | null;
  location: string | null;
  about: string | null;
  services: string[];
  profile_picture_url: string | null;
};

type ProfileUpdate = Omit<
  AdvisorProfile,
  "email" | "registration_number" | "profile_picture_url"
>;

type ProfileForm = {
  name: string;
  phone: string;
  nic: string;
  qualification: string;
  experience: string;
  location: string;
  about: string;
};

type ApiResponse<T> = {
  status: string;
  message?: string;
  data?: T;
};



function formFromProfile(profile: AdvisorProfile): ProfileForm {
  return {
    name: profile.full_name ?? "",
    phone: profile.phone ?? "",
    nic: profile.nic ?? "",
    qualification: profile.qualifications ?? "",
    experience:
      profile.experience_years === null
        ? ""
        : String(profile.experience_years),
    location: profile.location ?? "",
    about: profile.about ?? "",
  };
}

export default function MyAdvisorProfile() {
  const { refreshUser } = useAuth();

  const [profile, setProfile] = useState<AdvisorProfile | null>(null);
  const [form, setForm] = useState<ProfileForm>({
    name: "",
    phone: "",
    nic: "",
    qualification: "",
    experience: "",
    location: "",
    about: "",
  });
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      try {
        setLoading(true);
        setError("");

        const token = getAccessToken();
        if (!token) {
          throw new Error("Please sign in again to view your profile.");
        }

        const response = await fetch(
          `${import.meta.env.VITE_API_BASE_URL}/api/advisor/profile`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        const result =
          (await response.json()) as ApiResponse<AdvisorProfile>;

        if (!response.ok) {
          throw new Error(result.message || "Could not load your profile.");
        }

        if (!result.data) {
          throw new Error("The server returned an empty profile.");
        }

        if (!cancelled) {
          setProfile(result.data);
          setForm(formFromProfile(result.data));
          setSelectedServices(result.data.services ?? []);
          setDirty(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load your profile."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, []);

  const initials = useMemo(() => {
    const name = form.name.trim();

    if (!name) return "?";

    return name
      .split(/\s+/)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }, [form.name]);

  const update =
    (key: keyof ProfileForm) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((current) => ({ ...current, [key]: event.target.value }));
      setDirty(true);
      setError("");
      setSuccess("");
    };

  const toggleService = (label: string) => {
    setSelectedServices((current) =>
      current.includes(label)
        ? current.filter((service) => service !== label)
        : [...current, label]
    );
    setDirty(true);
    setError("");
    setSuccess("");
  };

  const handleCancel = () => {
    if (!profile) return;

    setForm(formFromProfile(profile));
    setSelectedServices(profile.services ?? []);
    setDirty(false);
    setError("");
    setSuccess("");
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!profile) {
      setError("Your profile has not loaded yet.");
      return;
    }

    const name = form.name.trim();
    if (name.length < 2) {
      setError("Please enter your full name.");
      return;
    }

    let experienceYears: number | null = null;
    if (form.experience.trim()) {
      experienceYears = Number(form.experience);

      if (
        !Number.isInteger(experienceYears) ||
        experienceYears < 0 ||
        experienceYears > 70
      ) {
        setError("Years of experience must be a whole number from 0 to 70.");
        return;
      }
    }

    const payload: ProfileUpdate = {
      full_name: name,
      phone: form.phone.trim() || null,
      qualifications: form.qualification.trim() || null,
      experience_years: experienceYears,
      location: form.location.trim() || null,
      about: form.about.trim() || null,
      services: selectedServices,
      nic: form.nic.trim() || null,
    };

    try {
      setSaving(true);

      const token = getAccessToken();
      if (!token) {
        throw new Error("Please sign in again before saving your profile.");
      }

      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/api/advisor/profile`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result =
        (await response.json()) as ApiResponse<Partial<AdvisorProfile>>;

      if (!response.ok) {
        throw new Error(result.message || "Could not save your profile.");
      }

      const updatedProfile: AdvisorProfile = {
        ...profile,
        ...payload,
        ...result.data,
        email: result.data?.email ?? profile.email,
      };

      setProfile(updatedProfile);
      setForm(formFromProfile(updatedProfile));
      setSelectedServices(updatedProfile.services ?? []);
      setDirty(false);

      await refreshUser();
      setSuccess("Your profile was saved.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not save your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const locationLabel = form.location.split(",")[0]?.trim();

  if (loading) {
    return (
      <section className="advisor-profile" aria-live="polite">
        <p>Loading your profile...</p>
      </section>
    );
  }

  if (!profile) {
    return (
      <section className="advisor-profile">
        <p role="alert">{error || "Your advisor profile could not be loaded."}</p>
      </section>
    );
  }

  return (
    <>
      <style>{css}</style>

      <section className="advisor-profile">
        <form className="ap-card" onSubmit={onSubmit} noValidate>
          <h2>Professional information</h2>

          {success && (
            <p className="ap-message ap-success" role="status">
              {success}
            </p>
          )}

          {error && (
            <p className="ap-message ap-error" role="alert">
              {error}
            </p>
          )}

          <div className="ap-upload">
            <div className="ap-avatar" aria-hidden="true">
              {profile.profile_picture_url ? (
                <img src={profile.profile_picture_url} alt="" />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <div>
              <strong>{form.name || "Your name"}</strong>
              <small>
                Profile picture upload can be enabled when its upload API is
                available.
              </small>
            </div>
          </div>

          <div className="ap-row">
            <div>
              <label htmlFor="apName">Full name</label>
              <input
                id="apName"
                type="text"
                maxLength={150}
                value={form.name}
                onChange={update("name")}
                required
              />
            </div>

            <div>
              <label htmlFor="apEmail">Email address</label>
              <input
                id="apEmail"
                type="email"
                value={profile.email}
                disabled
                readOnly
              />
            </div>
          </div>

          <div className="ap-row">
            <div>
              <label htmlFor="apPhone">Phone number</label>
              <input
                id="apPhone"
                type="text"
                maxLength={20}
                value={form.phone}
                onChange={update("phone")}
              />
            </div>

            <div>
              <label htmlFor="apQual">Qualification</label>
              <input
                id="apQual"
                type="text"
                maxLength={150}
                value={form.qualification}
                onChange={update("qualification")}
              />
            </div>
          </div>

         <div className="ap-row">
  <div>
    <label htmlFor="apNic">NIC</label>
    <input
      id="apNic"
      type="text"
      maxLength={20}
      value={form.nic}
      onChange={update("nic")}
    />
  </div>

  <div>
    <label htmlFor="apReg">Professional registration number</label>
    <input
      id="apReg"
      type="text"
      value={profile.registration_number ?? ""}
      disabled
      readOnly
    />
    <p className="ap-hint">
      Your registration number cannot be changed here.
    </p>
  </div>
</div>
          <div className="ap-row">
            <div>
              <label htmlFor="apExp">Years of experience</label>
              <input
                id="apExp"
                type="number"
                min={0}
                max={70}
                step={1}
                value={form.experience}
                onChange={update("experience")}
              />
            </div>

            <div>
              <label htmlFor="apLoc">Location</label>
              <input
                id="apLoc"
                type="text"
                maxLength={150}
                value={form.location}
                onChange={update("location")}
              />
            </div>
          </div>

          <label htmlFor="apAbout">
            About you <em>(shown to taxpayers)</em>
          </label>
          <textarea
            id="apAbout"
            maxLength={MAX_ABOUT}
            value={form.about}
            onChange={update("about")}
          />
          <div className="ap-count">
            {form.about.length} / {MAX_ABOUT}
          </div>

          <label>Services offered</label>
          <div className="ap-services">
            {SERVICES.map((service) => (
              <label key={service.label} className="ap-service">
                <input
                  type="checkbox"
                  checked={selectedServices.includes(service.label)}
                  onChange={() => toggleService(service.label)}
                />
                <span>{service.label}</span>
              </label>
            ))}
          </div>

          <div className="ap-actions">
            <button
              type="button"
              onClick={handleCancel}
              disabled={!dirty || saving}
              className="ap-cancel"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="ap-save"
              disabled={!dirty || saving}
            >
              {saving ? "Saving..." : "Save profile"}
            </button>
          </div>
        </form>

        <div className="ap-side">
          <section className="ap-status">
            <h2>Profile information</h2>
            <p>
              Your saved profile details are used to show your professional
              information to taxpayers.
            </p>
            <p>
              Your registration number and identity details are not shown on
              your public profile.
            </p>
          </section>

          <section className="ap-card">
            <h2>How taxpayers see you</h2>

            <div className="ap-preview">
              <div className="ap-who">
                <div className="ap-initials">{initials}</div>
                <div>
                  <b>{form.name || "Your name"}</b>
                  <small>{form.qualification || "Your qualification"}</small>
                </div>
              </div>

              <div className="ap-chips">
                <span className="ap-chip">
                  {form.experience
                    ? `${form.experience} years experience`
                    : "Experience not added"}
                </span>
                {locationLabel && (
                  <span className="ap-chip">{locationLabel}</span>
                )}
              </div>

              <p>{form.about || "Add a short introduction about yourself."}</p>

              <div className="ap-chips">
                {SERVICES.filter((service) =>
                  selectedServices.includes(service.label)
                ).map((service) => (
                  <span key={service.label} className="ap-tag">
                    {service.short}
                  </span>
                ))}
              </div>
            </div>

            <p className="ap-note">
              Your preview updates as you edit. Save your changes to keep them
              after leaving this page.
            </p>
          </section>
        </div>
      </section>
    </>
  );
}

const css = `
.advisor-profile{
  --ap-border:#2563eb; --ap-line:#d9e0ec; --ap-field:#f6f8fb; --ap-text:#1e293b; --ap-muted:#64748b;
  --ap-blue:#2563eb; --ap-soft:#e8f0ff; --ap-err-bg:#fee9e9; --ap-err-line:#f5a3a3;
  font-family:Inter,system-ui,sans-serif; color:var(--ap-text); font-size:13px;
  display:grid; grid-template-columns:minmax(0,1.75fr) minmax(0,1fr); gap:16px; align-items:start; padding:16px;
}
.advisor-profile *{box-sizing:border-box}
.advisor-profile h2{font-size:14px;font-weight:600;margin:0 0 12px}
.advisor-profile .ap-card{background:#fff;border:1px solid var(--ap-border);border-radius:12px;padding:14px}
.advisor-profile .ap-upload{display:flex;align-items:center;gap:12px;margin-bottom:14px}
.advisor-profile .ap-avatar{width:56px;height:56px;border-radius:50%;border:1px solid var(--ap-border);background:#fff;display:grid;place-items:center;color:var(--ap-blue);overflow:hidden;font-weight:600}
.advisor-profile .ap-avatar img{width:100%;height:100%;object-fit:cover}
.advisor-profile .ap-upload strong{display:block;color:var(--ap-text)}
.advisor-profile .ap-upload small{display:block;color:var(--ap-muted);font-size:11px;margin-top:3px}
.advisor-profile .ap-row{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:14px}
.advisor-profile label{display:block;font-size:11px;font-weight:500;margin-bottom:6px}
.advisor-profile label em{font-style:normal;color:var(--ap-muted)}
.advisor-profile input[type=text],.advisor-profile input[type=email],.advisor-profile input[type=number],.advisor-profile textarea{
  width:100%;border:1px solid var(--ap-line);background:var(--ap-field);border-radius:6px;padding:11px 10px;font:inherit;font-size:12px;color:var(--ap-text)}
.advisor-profile input:disabled{color:var(--ap-muted);cursor:not-allowed}
.advisor-profile input:focus,.advisor-profile textarea:focus{outline:2px solid var(--ap-blue);outline-offset:1px}
.advisor-profile textarea{height:78px;resize:vertical}
.advisor-profile .ap-hint{font-size:11px;color:var(--ap-muted);margin:8px 0 14px}
.advisor-profile .ap-count{text-align:right;font-size:10px;color:var(--ap-muted);margin:4px 0 14px}
.advisor-profile .ap-services{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.advisor-profile .ap-service{display:flex;align-items:center;gap:10px;margin:0;padding:12px 10px;border:1px solid var(--ap-line);border-radius:6px;background:#fff;font-size:12px;font-weight:400;cursor:pointer}
.advisor-profile .ap-service:has(input:checked){background:var(--ap-soft);border-color:var(--ap-blue)}
.advisor-profile .ap-service input{width:15px;height:15px;accent-color:var(--ap-blue);margin:0}
.advisor-profile .ap-service span{font-size:12px}
.advisor-profile .ap-actions{display:flex;justify-content:flex-end;gap:12px;margin-top:14px}
.advisor-profile .ap-save,.advisor-profile .ap-cancel{border-radius:8px;padding:11px 20px;font:inherit;font-size:12px;font-weight:600;cursor:pointer}
.advisor-profile .ap-save{border:0;color:#fff;background:var(--ap-blue)}
.advisor-profile .ap-save:disabled,.advisor-profile .ap-cancel:disabled{cursor:not-allowed;opacity:.55}
.advisor-profile .ap-cancel{border:1px solid var(--ap-line);background:#fff;color:var(--ap-text)}
.advisor-profile .ap-message{padding:10px 12px;border-radius:6px;margin:0 0 12px;font-size:12px}
.advisor-profile .ap-success{background:#ecfdf5;color:#166534}
.advisor-profile .ap-error{background:var(--ap-err-bg);color:#b91c1c}
.advisor-profile .ap-side{display:flex;flex-direction:column;gap:20px}
.advisor-profile .ap-status{background:#fffbe6;border:1px solid #f5dc7a;border-radius:12px;padding:14px}
.advisor-profile .ap-status p{font-size:11px;color:var(--ap-muted);margin:6px 0;line-height:1.5}
.advisor-profile .ap-preview{background:var(--ap-soft);border:1px solid var(--ap-blue);border-radius:10px;padding:12px;margin-top:4px}
.advisor-profile .ap-who{display:flex;gap:10px;align-items:center}
.advisor-profile .ap-initials{width:34px;height:34px;border-radius:50%;background:#fff;border:1px solid var(--ap-blue);display:grid;place-items:center;font-size:10px;font-weight:600}
.advisor-profile .ap-who b{font-size:13px;display:block}
.advisor-profile .ap-who small{color:var(--ap-muted);font-size:11px}
.advisor-profile .ap-chips{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
.advisor-profile .ap-chip{background:#fff;border:1px solid var(--ap-line);color:var(--ap-muted);border-radius:4px;padding:2px 6px;font-size:10px}
.advisor-profile .ap-tag{background:var(--ap-blue);color:#fff;border-radius:99px;padding:3px 9px;font-size:10px}
.advisor-profile .ap-preview p{margin:0;font-size:11px;line-height:1.5}
.advisor-profile .ap-note{font-size:11px;color:var(--ap-muted);margin:10px 0 0;line-height:1.5}
@media (max-width:900px){.advisor-profile{grid-template-columns:1fr}}
@media (max-width:560px){.advisor-profile .ap-row,.advisor-profile .ap-services{grid-template-columns:1fr}}
`;