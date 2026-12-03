const target = new URL('https://enginecore-cafe-production.up.railway.app/showcase/');
const query = new URLSearchParams(location.search);
for (const key of ['view','guide']) {
  const value = query.get(key);
  if (value && /^[a-z0-9-]{1,16}$/.test(value)) target.searchParams.set(key,value);
}
location.replace(target.href);
