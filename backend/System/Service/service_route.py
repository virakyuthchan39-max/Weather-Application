from fastapi import APIRouter
from .data_streaming import router as data_streaming_router
from .default_city_location import router as default_city_router 
from .favorite_list import router as favorite_list_router
from .personal import router as personal_router
from .personal_song import router as song_router
from .feedback import router as feedback_router

router = APIRouter()

router.include_router(data_streaming_router)
 
from .similar_city import router as similar_city_router
router = APIRouter()

router.include_router(data_streaming_router)
router.include_router(similar_city_router)
router.include_router(default_city_router)
router.include_router(favorite_list_router)
router.include_router(personal_router)
router.include_router(song_router)
router.include_router(feedback_router)