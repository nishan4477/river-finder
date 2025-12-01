import { getHelloMessage } from "../services/hello.service.js";

export const getHello = (req, res) => {
  const message = getHelloMessage();
  res.json({ message });
};
