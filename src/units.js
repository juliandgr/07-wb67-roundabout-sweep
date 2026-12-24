export const FT_TO_M = 0.3048;

export const VEHICLE_SPECS = {
  SU30: { label: 'SU-30', desc: 'Single-Unit Box Truck', widthFt: 8.0,  tractorWbFt: 20.0, trailerWbFt: 0.0,  cabLenFt: 30.0, trailerLenFt: 0.0  },
  WB40: { label: 'WB-40', desc: 'Intermediate Semi',     widthFt: 8.0,  tractorWbFt: 12.5, trailerWbFt: 27.5, cabLenFt: 19.0, trailerLenFt: 33.0 },
  WB67: { label: 'WB-67', desc: 'Interstate Semi',       widthFt: 8.5,  tractorWbFt: 19.5, trailerWbFt: 45.5, cabLenFt: 24.5, trailerLenFt: 53.0 },
};

export function formatLength(feet, unitSystem, decimals = 1) {
  return unitSystem === 'si'
    ? `${(feet * FT_TO_M).toFixed(decimals)} m`
    : `${feet.toFixed(decimals)} ft`;
}

export function formatSignedLength(feet, unitSystem, decimals = 1) {
  const val = unitSystem === 'si' ? feet * FT_TO_M : feet;
  const unit = unitSystem === 'si' ? 'm' : 'ft';
  const sign = val > 0.05 ? '+' : '';
  return `${sign}${val.toFixed(decimals)} ${unit}`;
}
