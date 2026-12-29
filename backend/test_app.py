import unittest
from unittest.mock import patch
import app as service

class ApiTests(unittest.TestCase):
    def setUp(self):
        self.client = service.app.test_client()

    def test_invalid_json_types(self):
        for body in ([], "text", {"text": 123}, {"text": []}, {"text": " "}):
            for route in ("/summarize", "/email", "/keypoints"):
                with self.subTest(body=body, route=route):
                    self.assertEqual(self.client.post(route, json=body).status_code, 400)

    def test_input_limit_without_silent_truncation(self):
        text = "a" * 1000 + " UNIQUE TAIL"
        with patch.object(service, "call_gemini", return_value=("ok", "ai")) as call:
            response = self.client.post("/summarize", json={"text": text})
            self.assertEqual(response.status_code, 200)
            self.assertIn("UNIQUE TAIL", call.call_args.args[0])
            self.assertEqual(response.json["source"], "ai")
        response = self.client.post("/summarize", json={"text": "x" * (service.MAX_INPUT_CHARS + 1)})
        self.assertEqual(response.status_code, 400)

    def test_demo_is_explicit_without_provider_key(self):
        with patch.object(service, "API_KEY", ""):
            for route in ("/summarize", "/email", "/keypoints"):
                response = self.client.post(route, json={"text": "First sentence. Second sentence."})
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json["source"], "demo")
                self.assertIn(service.DEMO_PREFIX, response.json["result"])

    def test_large_request_is_json_error(self):
        response = self.client.post("/summarize", json={"text": "x" * (129 * 1024)})
        self.assertEqual(response.status_code, 413)
        self.assertIn("error", response.json)

if __name__ == "__main__":
    unittest.main()
