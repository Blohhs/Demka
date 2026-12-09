import React, { useState } from "react";

export default function LoginPage({ users, onLogin, onBack, setNotice }) {
  const [loginInput, setLoginInput] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanedLogin = loginInput.trim();
    const foundUser = users.find((item) => item.login === cleanedLogin);

    if (!foundUser) {
      setNotice({
        type: "error",
        title: "Ошибка авторизации",
        message: "Пользователь с таким логином не найден.",
      });
      return;
    }

    onLogin(foundUser);
  };

  return (
    <div className="panel login-box">
      <div className="page-bar">
        <h1>Авторизация</h1>
        <button type="button" className="btn" onClick={onBack}>
          ← Назад
        </button>
      </div>
      
      <form onSubmit={handleSubmit}>
        <label htmlFor="login-input">
          <strong>Логин пользователя:</strong>
        </label>
        <input
          id="login-input"
          className="input"
          style={{ marginTop: 8 }}
          value={loginInput}
          onChange={(e) => setLoginInput(e.target.value)}
          placeholder="Например: client1, manager1, admin1"
        />
        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: "100%", marginTop: 12 }}
        >
          Войти
        </button>
      </form>
    </div>
  );
}