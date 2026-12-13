const base = '/api/v1';
async function request(path, {method='GET',body,signal}={}) {
  const timeout = AbortSignal.timeout(12000);
  const combined = signal ? AbortSignal.any([signal,timeout]) : timeout;
  try {
    const response = await fetch(base+path,{method,signal:combined,headers:{Accept:'application/json',...(body && {'Content-Type':'application/json'})},
      body:body && JSON.stringify(body)});
    if (!response.headers.get('content-type')?.includes('application/json')) throw Error('The server returned an unexpected response.');
    const result = await response.json();
    if (!result || typeof result.success !== 'boolean') throw Error('Unrecognized API response.');
    if (!response.ok || !result.success) throw Object.assign(Error(result.message),{errors:result.errors,status:response.status});
    return result;
  } catch (error) {
    if (timeout.aborted && !signal?.aborted) throw Error('Request timed out. Try again.');
    if (error instanceof TypeError) throw Error('Cannot reach the local server. Check the connection and retry.');
    if (error instanceof SyntaxError) throw Error('The server returned invalid JSON.');
    throw error;
  }
}
const path = id=>'/registrations/'+encodeURIComponent(id);
export const getRegistrations = (query,signal)=>request('/registrations?'+new URLSearchParams(query),{signal});
export const getRegistrationById = (id,signal)=>request(path(id),{signal});
export const createRegistration = (body,signal)=>request('/registrations',{method:'POST',body,signal});
export const updateRegistration = (id,body,signal)=>request(path(id),{method:'PUT',body,signal});
export const patchRegistration = (id,body,signal)=>request(path(id),{method:'PATCH',body,signal});
export const deleteRegistration = (id,signal)=>request(path(id),{method:'DELETE',signal});
export const getDashboardStats = signal=>request('/dashboard/stats',{signal});
export const getDomains = signal=>request('/domains',{signal});
export const checkApiHealth = signal=>request('/health',{signal});
export function notify(message) {
  const toast=document.querySelector('#themeToast');
  toast.querySelector('.toast-body').textContent=message;
  bootstrap.Toast.getOrCreateInstance(toast).show();
}
