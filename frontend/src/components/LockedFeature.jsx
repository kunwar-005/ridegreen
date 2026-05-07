/**
 * LockedFeature.jsx
 * Wraps any button/link and shows a tooltip explaining what's missing
 * when the feature is locked. Visually grays out the child.
 */
import { useState } from "react";
import { Lock, Clock, XCircle, CreditCard, Car } from "lucide-react";

/**
 * Props:
 *   locked       — boolean, if true the feature is disabled
 *   reason       — "pending" | "rejected" | "no_payment" | "no_vehicle" | null
 *   children     — the button/link to wrap
 *   className    — extra classes on the wrapper
 */
const REASON_CONFIG = {
  pending: {
    icon: Clock,
    color: "bg-yellow-50 border-yellow-200 text-yellow-700",
    title: "Pending Verification",
    body: "Your Student ID is under admin review. This feature unlocks once approved.",
  },
  rejected: {
    icon: XCircle,
    color: "bg-red-50 border-red-200 text-red-700",
    title: "Verification Rejected",
    body: "Your Student ID was rejected. Re-upload a valid document from Account Setup.",
  },
  no_payment: {
    icon: CreditCard,
    color: "bg-purple-50 border-purple-200 text-purple-700",
    title: "Payment Profile Missing",
    body: "Set up your UPI ID or Cash preference in Account Setup to continue.",
  },
  no_vehicle: {
    icon: Car,
    color: "bg-blue-50 border-blue-200 text-blue-700",
    title: "Vehicle Docs Required",
    body: "Upload your Driving License and vehicle details to unlock ride creation.",
  },
};

const LockedFeature = ({ locked, reason, children, className = "" }) => {
  const [showTip, setShowTip] = useState(false);

  if (!locked) return <>{children}</>;

  const cfg = REASON_CONFIG[reason] || REASON_CONFIG.pending;
  const Icon = cfg.icon;

  return (
    <div
      className={`relative ${className}`}
      onMouseEnter={() => setShowTip(true)}
      onMouseLeave={() => setShowTip(false)}
      onFocus={() => setShowTip(true)}
      onBlur={() => setShowTip(false)}
    >
      {/* Greyed-out child */}
      <div className="opacity-40 pointer-events-none select-none" aria-disabled="true">
        {children}
      </div>

      {/* Lock badge */}
      <div className="absolute top-2 right-2 bg-gray-800/80 text-white rounded-full p-1">
        <Lock className="w-3 h-3" />
      </div>

      {/* Tooltip */}
      {showTip && (
        <div
          className={`absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64
            border rounded-xl p-3 shadow-xl text-xs ${cfg.color}`}
          role="tooltip"
        >
          <div className="flex items-center gap-2 font-semibold mb-1">
            <Icon className="w-4 h-4" />
            {cfg.title}
          </div>
          <p>{cfg.body}</p>
          {/* Arrow */}
          <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0
            border-l-4 border-r-4 border-t-4 border-transparent border-t-current opacity-30" />
        </div>
      )}
    </div>
  );
};

export default LockedFeature;
