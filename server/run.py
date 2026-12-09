"""在本目录启动预约接口。监听 127.0.0.1:8000。"""

from pathlib import Path

import uvicorn

from app.main import create_app


def main() -> None:
    data = Path(__file__).resolve().parent / "data"
    data.mkdir(exist_ok=True)
    uvicorn.run(create_app(str(data / "app.db")), host="127.0.0.1", port=8000)


if __name__ == "__main__":
    main()
