export const semesters = { BSc: 8, 'BTech / BE': 8, BCA: 6, 'BA / BFA': 8, 'MSc / MCA': 4, Diploma: 6, Other: 12 };
export const tracks = {
  'Full Stack Development': ['frontendFramework', 'backendFramework', 'database'],
  'Artificial Intelligence': ['language', 'mlExperience', 'aiTools'],
  'Cloud Computing': ['cloudPlatform', 'cloudInterests'],
  'UI/UX Design': ['designTools', 'designExperience']
};
const common = ['Git', 'GitHub'];
const web = ['HTML','CSS','JavaScript','TypeScript','React','Angular','Bootstrap'];
const services = ['Node.js','Express.js','Python','Java','SQL','MongoDB','Docker','AWS'];
const skillGroups = {
  'Full Stack Development': [...web,...services], 'Frontend Development': web,
  'Backend Development': services, 'Cloud Computing': ['AWS','Docker','Linux','Python'],
  'Data Analytics': ['SQL','Python','Spreadsheets'], 'Data Science': ['SQL','Python','R'],
  'Artificial Intelligence': ['Python','Java','PyTorch'], Cybersecurity: ['Linux','Python','Docker'],
  'UI/UX Design': ['Figma','Prototyping','HTML','CSS']
};
export const skillOptions = [...new Set(Object.values(skillGroups).flat().concat(common))];
export function skillsFor(domain) { return [...(Object.hasOwn(skillGroups,domain) ? skillGroups[domain] : []), ...common]; }
export function applicable(field, data) {
  if (field.track) return field.track === data.domain;
  if (field.name === 'specialization') return Boolean(data.course && !['Other','Diploma'].includes(data.course));
  return true;
}
export const passwordLabels = ['12 or more characters','An uppercase letter','A lowercase letter','A number','A special character','Avoid common words and repeated patterns'];
export function passwordChecks(value) {
  return [value.length >= 12, /[A-Z]/.test(value), /[a-z]/.test(value), /\d/.test(value),
    /[^\p{L}\p{N}\s]/u.test(value), Boolean(value) && !/password|qwerty|letmein|123456|welcome|(.{1,8})\1\1|^(.+)\2$/i.test(value)];
}
export function fieldError(field, value, data) {
  if (!applicable(field,data)) return '';
  if (field.name === 'skills') {
    if (!Array.isArray(value) || !value.length || new Set(value).size !== value.length ||
        value.some(skill => !skillsFor(data.domain).includes(skill))) return 'Choose distinct skills available for this domain.';
    return '';
  }
  if (!value) return field.optional ? '' : 'Please complete this field.';
  if (field.options && !field.options.includes(value)) return 'Choose a listed option.';
  if (value.length < (field.min || 0)) return 'Enter at least ' + field.min + ' characters.';
  if (value.length > field.max) return 'Use ' + field.max + ' characters or fewer.';
  switch (field.name) {
    case 'fullName': return /^\p{L}[\p{L}\p{M}]*(?:[ '\u2019-][\p{L}\p{M}]+)*$/u.test(value) ? '' : 'Use letters, spaces, apostrophes or hyphens.';
    case 'email': return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? '' : 'Enter a valid email, such as alex@example.com.';
    case 'phone': return /^\+?(?:\(\d+\)|\d)[\d ()-]*$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g,'')) ? '' : 'Use 7–15 digits with optional spaces, parentheses or hyphens.';
    case 'semester': return +value <= (semesters[data.course] || 0) ? '' : 'Choose a semester offered for this course.';
    case 'hours': return /^\d+$/.test(value) && +value >= 1 && +value <= 40 ? '' : 'Enter a whole number from 1 to 40.';
    case 'terms': return value === 'accepted' ? '' : 'Accept the demonstration terms.';
    case 'password': return passwordChecks(value).every(Boolean) ? '' : 'Meet each demonstration requirement below.';
    case 'confirmation': return value === data.password ? '' : 'The demonstration passwords must match.';
    case 'github': case 'portfolio':
      try { if (/^https?:\/\/[^/\s\\]/i.test(value) && !/[\s\\]/.test(value) && new URL(value).hostname) return ''; } catch {}
      return 'Enter a full HTTP or HTTPS URL.';
    default: return '';
  }
}
