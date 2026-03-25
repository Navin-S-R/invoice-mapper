from pathlib import Path

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
	embedding_model: str = "all-MiniLM-L6-v2"
	data_dir: Path = Path("data")
	host: str = "0.0.0.0"
	port: int = 8001
	frontend_url: str = "http://localhost:5173"

	model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}

	@property
	def global_db_path(self) -> Path:
		return self.data_dir / "global.db"

	@property
	def chroma_dir(self) -> Path:
		return self.data_dir / "chroma"

	def site_db_path(self, site_id: str) -> Path:
		return self.data_dir / "sites" / site_id / "master_data.db"


settings = Settings()
