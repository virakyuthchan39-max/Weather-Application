from fastapi import APIRouter
from .websocket_token import router as Websokect_router
from .chat_public import router as Public_Router
from .chat_user_info import router as Info_Router
from .chat_user_online import router as Online_Router
from .chat_private import router as Private_Router
from .chat_user_action import router as Action_Router

router = APIRouter(prefix="/chat")

router.include_router(Websokect_router)
router.include_router(Online_Router)
router.include_router(Info_Router)
router.include_router(Private_Router)
router.include_router(Public_Router)
router.include_router(Action_Router)

