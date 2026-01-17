export function generateRandomEmail(prefix = "test"): string {
  const domains = ["mail.de", "test.com", "example.org", "user.net"];
  const timestamp = Date.now();
  const randomNum = Math.floor(Math.random() * 10000);
  const domain = domains[Math.floor(Math.random() * domains.length)];

  return `${prefix}_${timestamp}_${randomNum}@${domain}`;
}

export function signupRequest(email: string, password: string): Request {
  return new Request("http://localhost:3000/api/signup", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });
}
export function loginRequest(email: string, password: string): Request {
  return new Request("http://localhost:3000/api/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });
}
