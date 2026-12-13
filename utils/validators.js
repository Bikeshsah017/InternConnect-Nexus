const domains = require('./catalog').map(([name]) => name);
const sections = [
  {
    title: 'Personal information',
    icon: 'person',
    fields: [
      {
        name: 'fullName',
        label: 'Full name',
        min: 2,
        max: 100,
        placeholder: 'Alex Morgan',
      },
      {
        name: 'email',
        label: 'Email address',
        type: 'email',
        max: 254,
        placeholder: 'alex@example.com',
      },
      {
        name: 'phone',
        label: 'Phone number',
        type: 'tel',
        optional: true,
        max: 32,
        placeholder: '+1 202 555 0142',
      },
    ],
  },
  {
    title: 'Education',
    icon: 'book',
    fields: [
      {
        name: 'college',
        label: 'College or university',
        max: 160,
        placeholder: 'Northbridge University',
      },
      {
        name: 'course',
        label: 'Degree or course',
        options: [
          'BSc',
          'BTech / BE',
          'BCA',
          'BA / BFA',
          'MSc / MCA',
          'Diploma',
          'Other',
        ],
      },
      {
        name: 'specialization',
        label: 'Specialization',
        max: 120,
        placeholder: 'Computer science',
      },
      {
        name: 'year',
        label: 'Current academic year',
        options: ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5 or above'],
      },
    ],
  },
  {
    title: 'Internship preferences',
    icon: 'case',
    fields: [
      { name: 'domain', label: 'Internship domain', options: domains },
      {
        name: 'focus',
        label: 'Domain focus',
        optional: true,
        max: 120,
        placeholder: 'An area you want to explore',
      },
      {
        name: 'experience',
        label: 'Experience level',
        options: ['Beginner', 'Intermediate', 'Advanced'],
      },
      {
        name: 'duration',
        label: 'Preferred duration',
        options: ['4 weeks', '8 weeks', '12 weeks', '6 months'],
      },
      {
        name: 'hours',
        label: 'Available hours per week',
        type: 'number',
        placeholder: '10',
        max: 2,
      },
      {
        name: 'mode',
        label: 'Preferred work mode',
        type: 'radio',
        options: ['Remote', 'Hybrid', 'On-site'],
      },
    ],
  },
  {
    title: 'Technical skills',
    icon: 'code-slash',
    fields: [
      {
        name: 'skills',
        label: 'Technical skills',
        type: 'checkbox',
        options: [
          'HTML',
          'CSS',
          'JavaScript',
          'Node.js',
          'Python',
          'SQL',
          'Figma',
          'Git',
        ],
      },
    ],
  },
  {
    title: 'Additional information',
    icon: 'link',
    fields: [
      {
        name: 'motivation',
        label: 'Motivation statement',
        type: 'textarea',
        min: 20,
        max: 500,
        placeholder:
          'What would you like to learn or build during this internship?',
      },
      {
        name: 'github',
        label: 'GitHub profile URL',
        type: 'url',
        optional: true,
        max: 500,
        placeholder: 'https://github.com/example',
      },
      {
        name: 'portfolio',
        label: 'Portfolio URL',
        type: 'url',
        optional: true,
        max: 500,
        placeholder: 'https://example.com',
      },
    ],
  },
  {
    title: 'Terms and confirmation',
    icon: 'check-circle',
    fields: [
      {
        name: 'terms',
        label:
          'I agree to use fictional information in this local demonstration.',
        type: 'terms',
      },
    ],
  },
];
const { fieldError, applicable, tracks, skillOptions } = require('../public/js/rules.mjs');
const [personal, education, preferences, skills, extra, terms] = sections;
personal.fields.push({name:'displayName',label:'Preferred display name',max:60});
education.fields.push({name:'semester',label:'Current semester',options:Array.from({length:12},(_,i)=>String(i+1))},
  {name:'graduation',label:'Expected graduation year',options:Array.from({length:9},(_,i)=>String(new Date().getFullYear()+i))});
const labels = {
  frontendFramework:'Frontend framework', backendFramework:'Backend framework', database:'Database preference',
  language:'Programming language', mlExperience:'Machine learning experience', aiTools:'Preferred AI tools',
  cloudPlatform:'Preferred cloud platform', cloudInterests:'Cloud technology interests',
  designTools:'Preferred design tools', designExperience:'Design experience'
};
for (const [track,names] of Object.entries(tracks)) {
  for (const name of names) preferences.fields.push({name,label:labels[name],track,max:100});
}
skills.fields[0].options = skillOptions;
preferences.fields.push(...skills.fields,...extra.fields);
terms.title = 'Validation and review';
terms.fields.unshift({name:'password',label:'Demonstration password',type:'password',max:128},
  {name:'confirmation',label:'Confirm demonstration password',type:'password',max:128});
const wizard = [personal, education, preferences, terms];
const fields = wizard.flatMap(section => section.fields);
const known = new Set(fields.map(field => field.name));

function validateRegistration(body, {api = false} = {}) {
  const values = {}, errors = {}, data = Object.create(null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) body = {};
  if (Object.keys(body).some(key => !known.has(key))) errors.form = 'The form contained an unexpected field.';
  for (const field of fields) {
    const raw = body[field.name];
    if (field.name === 'skills') {
      data.skills = raw === undefined ? [] : [].concat(raw).map(item => typeof item === 'string' ? item.trim() : '');
    } else {
      if (raw !== undefined && typeof raw !== 'string') errors[field.name] = 'Enter one value for this field.';
      data[field.name] = typeof raw !== 'string' ? '' : field.type === 'password' ? raw : raw.trim();
    }
  }
  for (const field of fields) {
    if (api && field.type === "password") continue;
    if (!applicable(field,data)) { delete errors[field.name]; continue; }
    const error = fieldError(field,data[field.name],data);
    if (error) errors[field.name] ||= error;
    if (field.type === 'password') continue;
    values[field.name] = field.name === 'skills' ? skillOptions.filter(skill => data.skills.includes(skill)) :
      data[field.name].slice(0,field.max || 160);
  }
  return { values, errors };
}
module.exports = {sections:wizard,fields,validateRegistration};
