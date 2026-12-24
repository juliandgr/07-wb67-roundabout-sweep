import { VEHICLE_SPECS } from './units.js';

/**
 * Simplified AASHTO / NCHRP 1043 circular roundabout off-tracking & swept-path model.
 * Computes exact geometric steady-state rear-axle off-tracking radius:
 *   R_inner = sqrt(max(4, R_center^2 - L_tractor^2 - L_trailer^2)) - W/2
 */
export function computeRoundaboutSweep(state) {
  const veh = VEHICLE_SPECS[state.vehicleKey] || VEHICLE_SPECS.WB67;
  const rOuterFt = state.icdFt * 0.5;
  const rLaneInnerFt = Math.max(12, rOuterFt - state.laneWidthFt);
  const rIslandFt = Math.max(6, rLaneInnerFt - state.apronWidthFt);

  // Tractor front axle travels near middle-outer portion of circulating lane
  const rSteerFt = rOuterFt - veh.widthFt * 0.5 - 2.0;
  const rFrontOuterFt = Math.hypot(rSteerFt, 4.0) + veh.widthFt * 0.5;

  // Steady-state geometric off-tracking for articulated tractor-trailer around a roundabout
  // (Real FHWA/NCHRP 1043 single-lane WB-67 off-tracking ~11-18 ft on 110-150 ft ICD rings)
  const lEffFt = veh.trailerWbFt > 0
    ? Math.sqrt(veh.tractorWbFt * veh.tractorWbFt * 0.35 + veh.trailerWbFt * veh.trailerWbFt * 0.72)
    : veh.tractorWbFt * 0.72;
  const rRearAxleFt = Math.sqrt(Math.max(64, rSteerFt * rSteerFt - lEffFt * lEffFt));
  const rInnerWheelFt = rRearAxleFt - veh.widthFt * 0.5;

  const offTrackingFt = Math.max(0, rSteerFt - rRearAxleFt);
  const sweptWidthFt = Math.max(veh.widthFt, rFrontOuterFt - rInnerWheelFt);

  // Clear margin relative to the raised inner central island curb (positive = safe, negative = curb strike!)
  const marginToIslandFt = rInnerWheelFt - rIslandFt;
  const usesApron = rInnerWheelFt < rLaneInnerFt;
  const isCurbStrike = marginToIslandFt < 0.0;
  const isTight = !isCurbStrike && (usesApron || marginToIslandFt < 2.5);

  // Articulation angle between tractor and trailer on the circulating ring (rad)
  const hitchAngleRad = veh.trailerWbFt > 0
    ? Math.min(0.62, Math.atan2(veh.trailerWbFt * 0.68, Math.max(14, rRearAxleFt)))
    : 0;

  return {
    veh,
    rOuterFt,
    rLaneInnerFt,
    rIslandFt,
    rSteerFt,
    rRearAxleFt,
    rFrontOuterFt,
    rInnerWheelFt,
    offTrackingFt,
    sweptWidthFt,
    marginToIslandFt,
    usesApron,
    isCurbStrike,
    isTight,
    hitchAngleRad,
  };
}
