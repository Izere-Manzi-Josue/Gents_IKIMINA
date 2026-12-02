"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

type Group = {
id: string;
name: string;
monthlyShare: number;
penaltyAmount: number;
penaltyPercent: number;
dueDay: number;
currency: string;
timezone: string;
};

type Props = {
  group: Group;
  adminEmail: string;
};

const currencies = [
"RWF",
"USD",
"EUR",
"KES",
"UGX",
"TZS",
];

export default function SettingsForm({ group, adminEmail }: Props) {
const router = useRouter();
const [monthlyShare, setMonthlyShare] = useState(
String(group.monthlyShare),
);

const [penaltyPercent, setPenaltyPercent] = useState(
String(group.penaltyPercent),
);

const [dueDay, setDueDay] = useState(group.dueDay);

const [groupName, setGroupName] = useState(group.name);

const [currency, setCurrency] = useState(group.currency);

const [timezone, setTimezone] = useState(group.timezone);
const [adminEmailValue, setAdminEmailValue] = useState(adminEmail);
const [adminPassword, setAdminPassword] = useState("");

const [compoundMonthly, setCompoundMonthly] = useState(false);

const [allocateOldestFirst, setAllocateOldestFirst] =
useState(true);

const [secondApprover, setSecondApprover] = useState(false);

const [selfRegister, setSelfRegister] = useState(false);

const [paymentReminders, setPaymentReminders] = useState(true);

const [saving, setSaving] = useState(false);

const [message, setMessage] = useState("");

const [error, setError] = useState("");
const [showAdminPassword, setShowAdminPassword] = useState(false);
const monthlyShareNumber =
Number(monthlyShare.replace(/,/g, "")) || 0;

const penaltyPercentNumber =
Number(penaltyPercent.replace(/,/g, "")) || 0;

const calculatedPenalty = Math.round(
monthlyShareNumber * (penaltyPercentNumber / 100),
);

useEffect(() => {
setMessage("");
setError("");
}, [
monthlyShare,
penaltyPercent,
dueDay,
groupName,
currency,
]);

function formatNumber(value: number) {
return new Intl.NumberFormat("en-US").format(value);
}

function handleMonthlyShareChange(value: string) {
const clean = value.replace(/[^\d]/g, "");


setMonthlyShare(clean);


}

function handlePenaltyChange(value: string) {
const clean = value.replace(/[^\d]/g, "");

setPenaltyPercent(clean);


}

function decreaseDueDay() {
setDueDay((current) => Math.max(1, current - 1));
}

function increaseDueDay() {
setDueDay((current) => Math.min(28, current + 1));
}

async function saveChanges() {
setSaving(true);
setMessage("");
setError("");


try {
  if (!groupName.trim()) {
    throw new Error("Group name is required.");
  }

  if (monthlyShareNumber <= 0) {
    throw new Error("Monthly share must be greater than 0.");
  }

  if (
    penaltyPercentNumber < 0 ||
    penaltyPercentNumber > 100
  ) {
    throw new Error(
      "Penalty rate must be between 0% and 100%.",
    );
  }

  if (dueDay < 1 || dueDay > 28) {
    throw new Error(
      "Due day must be between 1 and 28.",
    );
  }

  const response = await fetch("/api/settings", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      groupId: group.id,
      name: groupName.trim(),
      monthlyShare: monthlyShareNumber,
      penaltyPercent: penaltyPercentNumber,
      penaltyAmount: calculatedPenalty,
      dueDay,
      currency,
      timezone,
      compoundMonthly,
      allocateOldestFirst,
      secondApprover,
      selfRegister,
      paymentReminders,
      adminEmail: adminEmailValue.trim(),
      adminPassword,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || "Could not save settings.",
    );
  }

  setMessage("Changes saved successfully.");
  router.refresh();

  setTimeout(() => {
    setMessage("");
  }, 3000);
} catch (err) {
  setError(
    err instanceof Error
      ? err.message
      : "Could not save settings.",
  );
} finally {
  setSaving(false);
}


}

return (
  <div className="settings-content">
    {/* TOP ACTION */}
    <div className="settings-topbar justify-between [height:68px] [display:flex] [align-items:center]">
      {" "}
      <h1>Group settings</h1>
      <div className="settings-actionbar max-[700px]:[top:10px] max-[700px]:[right:14px]">
        {" "}
        <button
          type="button"
          className="settings-save-button [min-width:139px] [height:39px] [padding:0_20px] [border:0] [border-radius:10px] [background:#2f6e4a] [color:white] [font-family:inherit] [font-size:13px] [font-weight:700] [cursor:pointer] [transition:background_150ms_ease,_transform_150ms_ease] max-[700px]:[min-width:118px] max-[700px]:[height:38px] max-[700px]:[padding:0_14px] max-[700px]:[font-size:12px]"
          onClick={saveChanges}
          disabled={saving}
        >
          {saving ? "Saving..." : "Save changes"}{" "}
        </button>{" "}
      </div>{" "}
    </div>

    {/* INFORMATION */}
    <div className="settings-notice [min-height:71px] [box-sizing:border-box] [display:flex] [align-items:flex-start] [gap:12px] [padding:14px_16px] [margin-bottom:16px] [border:1px_solid_#ecd59e] [border-radius:11px] [background:#fff2d5] max-[700px]:[padding:13px]">
      <span className="settings-notice-icon [width:16px] [height:16px] [flex:0_0_16px] [display:flex] [align-items:center] [justify-content:center] [margin-top:1px] [border:1.5px_solid_#b77a19] [border-radius:50%] [color:#a86f15] [font-size:10px] [font-weight:700]">
        !
      </span>

      <p>
        Changes to the share or penalty rate apply to{" "}
        <strong>future cycles only</strong> — past months keep the values they
        were calculated with. Major changes should follow a group vote.
      </p>
    </div>

    {/* FEEDBACK */}
    {error && (
      <div className="settings-feedback settings-feedback-error [margin-bottom:16px] [padding:11px_14px] [border-radius:9px] [font-size:12px] [color:#a23f27] [background:#fff0e9] [border:1px_solid_#edc9ba]">
        {error}
      </div>
    )}

    {message && (
      <div className="settings-feedback settings-feedback-success [margin-bottom:16px] [padding:11px_14px] [border-radius:9px] [font-size:12px] [color:#27613f] [background:#edf6ef] [border:1px_solid_#cfe2d3]">
        {message}
      </div>
    )}

    {/* SETTINGS GRID */}
    <div className="settings-grid [display:grid] [grid-template-columns:minmax(0,_1fr)_minmax(0,_1fr)] [gap:18px] max-[1050px]:[grid-template-columns:1fr]">
      {/* CONTRIBUTION RULES */}
      <section className="settings-card [min-width:0] [padding:22px] [background:#fffdf9] [border:1px_solid_#e4ddcf] [border-radius:15px] [box-shadow:0_1px_2px_rgba(41,_37,_31,_0.025)] max-[1050px]:[width:100%] max-[1050px]:[box-sizing:border-box] max-[700px]:[padding:18px] max-[700px]:[border-radius:13px] max-[440px]:[padding:15px]">
        <div className="settings-card-heading [margin-bottom:17px]">
          <h2>Contribution rules</h2>
          <p>What every member owes each month.</p>
        </div>

        <div className="settings-field [min-width:0]">
          <label htmlFor="monthly-share">Monthly share</label>

          <div className="settings-input-suffix [position:relative]">
            <input
              id="monthly-share"
              type="text"
              inputMode="numeric"
              value={monthlyShare ? formatNumber(monthlyShareNumber) : ""}
              onChange={(e) => handleMonthlyShareChange(e.target.value)}
            />

            <span>{currency}</span>
          </div>
        </div>

        <div className="settings-field [min-width:0]">
          <label>Due day of month</label>

          <div className="due-day-control [height:49px] [display:grid] [grid-template-columns:36px_1fr_36px] [align-items:center] [gap:8px] [padding:0_8px] [box-sizing:border-box] [border:1px_solid_#ded5c5] [border-radius:10px] [background:#fffdf9]">
            <button
              type="button"
              onClick={decreaseDueDay}
              aria-label="Decrease due day"
            >
              −
            </button>

            <strong>{dueDay}th</strong>

            <button
              type="button"
              onClick={increaseDueDay}
              aria-label="Increase due day"
            >
              +
            </button>
          </div>

          <small>Penalties generate the day after.</small>
        </div>
      </section>

      {/* PENALTIES */}
      <section className="settings-card [min-width:0] [padding:22px] [background:#fffdf9] [border:1px_solid_#e4ddcf] [border-radius:15px] [box-shadow:0_1px_2px_rgba(41,_37,_31,_0.025)] max-[1050px]:[width:100%] max-[1050px]:[box-sizing:border-box] max-[700px]:[padding:18px] max-[700px]:[border-radius:13px] max-[440px]:[padding:15px]">
        <div className="settings-card-heading [margin-bottom:17px]">
          <h2>Penalties</h2>
          <p>Late fee for a missed month.</p>
        </div>

        <div className="penalty-rate-row [display:grid] [grid-template-columns:minmax(0,_1fr)_20px_minmax(0,_1fr)] [gap:8px] [align-items:end] max-[700px]:[grid-template-columns:1fr] max-[700px]:[gap:10px]">
          <div className="settings-field [min-width:0]">
            <label htmlFor="penalty-rate">Penalty rate</label>

            <div className="settings-input-suffix [position:relative]">
              <input
                id="penalty-rate"
                type="text"
                inputMode="numeric"
                value={penaltyPercent}
                onChange={(e) => handlePenaltyChange(e.target.value)}
              />

              <span>%</span>
            </div>
          </div>

          <div className="penalty-equals [padding-bottom:15px] [color:#71675b] [font-size:12px] [text-align:center] max-[700px]:[display:none]">
            =
          </div>

          <div className="settings-field [min-width:0]">
            <label>Penalty amount</label>

            <div className="settings-calculated [height:49px] [box-sizing:border-box] [display:flex] [align-items:center] [justify-content:space-between] [padding:0_14px] [border:1px_dashed_#d7cdbb] [border-radius:10px] [background:#f7f2e8]">
              <strong>{formatNumber(calculatedPenalty)}</strong>

              <span>{currency}</span>
            </div>
          </div>
        </div>

        <div className="settings-toggle-row [min-height:44px] [display:flex] [align-items:center] [justify-content:space-between] [gap:18px] [margin-top:16px]">
          <div>
            <strong>Compound monthly</strong>
            <span>Penalty grows each month unpaid</span>
          </div>

          <button
            type="button"
            className={`settings-toggle ${
              compoundMonthly ? "active" : ""
            } [position:relative] [width:45px] [height:25px] [flex:0_0_45px] [padding:0] [border:0] [border-radius:999px] [background:#d8d3c9] [cursor:pointer] [transition:background_150ms_ease]`}
            onClick={() => setCompoundMonthly((value) => !value)}
            aria-label="Toggle compound monthly"
            aria-pressed={compoundMonthly}
          >
            <span />
          </button>
        </div>

        <div className="settings-toggle-row [min-height:44px] [display:flex] [align-items:center] [justify-content:space-between] [gap:18px] [margin-top:16px]">
          <div>
            <strong>Allocate oldest unpaid first</strong>
            <span>Auto-apply payments to oldest months</span>
          </div>

          <button
            type="button"
            className={`settings-toggle ${
              allocateOldestFirst ? "active" : ""
            } [position:relative] [width:45px] [height:25px] [flex:0_0_45px] [padding:0] [border:0] [border-radius:999px] [background:#d8d3c9] [cursor:pointer] [transition:background_150ms_ease]`}
            onClick={() => setAllocateOldestFirst((value) => !value)}
            aria-label="Toggle oldest unpaid first"
            aria-pressed={allocateOldestFirst}
          >
            <span />
          </button>
        </div>
      </section>

      {/* GROUP PROFILE */}
      <section className="settings-card [min-width:0] [padding:22px] [background:#fffdf9] [border:1px_solid_#e4ddcf] [border-radius:15px] [box-shadow:0_1px_2px_rgba(41,_37,_31,_0.025)] max-[1050px]:[width:100%] max-[1050px]:[box-sizing:border-box] max-[700px]:[padding:18px] max-[700px]:[border-radius:13px] max-[440px]:[padding:15px]">
        <div className="settings-card-heading [margin-bottom:17px]">
          <h2>Group profile</h2>
          <p>Identity &amp; locale.</p>
        </div>

        <div className="settings-field [min-width:0]">
          <label htmlFor="group-name">Group name</label>

          <input
            id="group-name"
            type="text"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
          />
        </div>

        <div className="group-profile-row [display:grid] [grid-template-columns:minmax(0,_1fr)_minmax(0,_1fr)] [gap:12px] max-[700px]:[grid-template-columns:1fr] max-[700px]:[gap:0]">
          <div className="settings-field [min-width:0]">
            <label htmlFor="currency">Currency</label>

            <div className="settings-select-wrapper [position:relative]">
              <select
                id="currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {currencies.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="settings-field [min-width:0]">
            <label htmlFor="timezone">Cycle start</label>

            <input
              id="timezone"
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              placeholder="January 2025"
            />
          </div>
        </div>
      </section>

      {/* ADMIN ACCOUNT */}
      <section className="settings-card [min-width:0] [padding:22px] [background:#fffdf9] [border:1px_solid_#e4ddcf] [border-radius:15px] [box-shadow:0_1px_2px_rgba(41,_37,_31,_0.025)] max-[1050px]:[width:100%] max-[1050px]:[box-sizing:border-box] max-[700px]:[padding:18px] max-[700px]:[border-radius:13px] max-[440px]:[padding:15px]">
        <div className="settings-card-heading [margin-bottom:17px]">
          <h2>Admin account</h2>
          <p>One treasurer account used for sign-in and password recovery.</p>
        </div>
        <div className="settings-field [min-width:0]">
          <label htmlFor="admin-email">Admin email</label>
          <input
            id="admin-email"
            type="email"
            value={adminEmailValue}
            onChange={(e) => setAdminEmailValue(e.target.value)}
            required
          />
          <small>Forgot password uses this email address.</small>
        </div>
      
        <div className="settings-field [min-width:0]">
          <label htmlFor="admin-password">New admin password</label>

          <div className="relative">
            <input
              id="admin-password"
              type={showAdminPassword ? "text" : "password"}
              minLength={8}
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              placeholder="Leave blank to keep current password"
              className="w-full pr-11"
            />

            <button
              type="button"
              onClick={() => setShowAdminPassword((prev) => !prev)}
              aria-label={showAdminPassword ? "Hide password" : "Show password"}
              aria-pressed={showAdminPassword}
              className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center border-0 bg-transparent text-[#81786d] hover:text-[#26231e]"
            >
              {showAdminPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <small>Leave blank to keep the current password.</small>
        </div>

      </section>

      {/* GOVERNANCE */}
      <section className="settings-card [min-width:0] [padding:22px] [background:#fffdf9] [border:1px_solid_#e4ddcf] [border-radius:15px] [box-shadow:0_1px_2px_rgba(41,_37,_31,_0.025)] max-[1050px]:[width:100%] max-[1050px]:[box-sizing:border-box] max-[700px]:[padding:18px] max-[700px]:[border-radius:13px] max-[440px]:[padding:15px]">
        <div className="settings-card-heading [margin-bottom:17px]">
          <h2>Governance</h2>
          <p>Approvals &amp; access.</p>
        </div>

        <SettingsToggle
          label="Second approver for withdrawals"
          description="A second admin must co-sign"
          checked={secondApprover}
          onChange={setSecondApprover}
        />

        <SettingsToggle
          label="Members self-register"
          description="Admin approves new sign-ups"
          checked={selfRegister}
          onChange={setSelfRegister}
        />

        <SettingsToggle
          label="Payment reminders"
          description="Notify members before the 7th"
          checked={paymentReminders}
          onChange={setPaymentReminders}
        />
      </section>
    </div>
  </div>
);
}

type ToggleProps = {
label: string;
description: string;
checked: boolean;
onChange: (value: boolean) => void;
};

function SettingsToggle({
label,
description,
checked,
onChange,
}: ToggleProps) {
return ( <div className="settings-toggle-row [min-height:44px] [display:flex] [align-items:center] [justify-content:space-between] [gap:18px] [margin-top:16px]"> <div> <strong>{label}</strong> <span>{description}</span> </div>

  <button
    type="button"
    className={`settings-toggle ${
      checked ? "active" : ""
    } [position:relative] [width:45px] [height:25px] [flex:0_0_45px] [padding:0] [border:0] [border-radius:999px] [background:#d8d3c9] [cursor:pointer] [transition:background_150ms_ease]`}
    onClick={() => onChange(!checked)}
    aria-label={`Toggle ${label}`}
    aria-pressed={checked}
  >
    <span />
  </button>
</div>

);
}
