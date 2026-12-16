const createRequest = async (options = {}) => {
  const { url, method = 'GET', data = null } = options;

  const fetchOptions = {
    method,
    headers: {},
  };

  if (data) {
    fetchOptions.headers['Content-Type'] = 'application/json';
    fetchOptions.body = JSON.stringify(data);
  }

  const response = await fetch(url, fetchOptions);
  const body = await response.json().catch(() => null);

  return {
    ok: response.ok,
    status: response.status,
    data: body,
  };
};

export default createRequest;
