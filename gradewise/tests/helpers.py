import io
import shutil
import tempfile

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils import timezone
from PIL import Image

from core.models import Profile, Subject, Topic
from coursework.models import Criterion, Project
from coursework.views import save_version

UPLOADS = tempfile.mkdtemp(prefix="gradewise-tests-")


def jpeg(exif=True):
    image, out = Image.new("RGB", (40, 60), "white"), io.BytesIO()
    data = image.getexif()
    if exif:
        data[0x010F] = "SecretCamera"
        data.get_ifd(0x8825)[1] = "N"
    image.save(out, "JPEG", exif=data)
    return SimpleUploadedFile("my name.jpg", out.getvalue(), "image/jpeg")


@override_settings(MEDIA_ROOT=UPLOADS, AI_API_KEY="", AI_MODEL="",
                   PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class AppTest(TestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(UPLOADS, ignore_errors=True)

    def setUp(self):
        self.ann, self.ben = self.person("ann"), self.person("ben")
        self.subject = Subject.objects.create(owner=self.ann, name="Biology", level="gcse", board="aqa")
        self.topic = Topic.objects.create(subject=self.subject, name="Cells")
        self.client.force_login(self.ann)

    def person(self, name, **flags):
        user = get_user_model().objects.create_user(name, password="correct-horse-9")
        Profile.objects.create(user=user, pseudonym=f"{name}-x", **flags)
        return user

    def project(self, kind="practice", owner=None):
        subject = self.subject if owner in (None, self.ann) else owner.subjects.first()
        project = Project.objects.create(
            owner=owner or self.ann, subject=subject, title=f"My {kind}", kind=kind, deadline=timezone.localdate())
        Criterion.objects.create(project=project, text="Uses evidence")
        return project

    def version(self, project):
        from core.uploads import clean_upload
        return save_version(project, {"note": "", "files": [clean_upload(jpeg())]})
