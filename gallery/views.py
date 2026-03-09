import base64
from django.core.files.base import ContentFile # Обертка для сохранения файлов

#from django.shortcuts import render
from django.http import HttpResponse
from django.contrib import messages

from django.shortcuts import render, redirect
from django.db.models import Q # Импортируем Q-object для сложного поиска
from .models import Asset
from .forms import AssetForm

# request — это "письмо" от браузера с данными о пользователе
#def home(request):
    # Мы пока не используем HTML-шаблоны, просто вернем строку.
#    return HttpResponse("<h1>Добро пожаловать в 3D Хранилище</h1><p>Система работает.</p>")
def about(request):
    faker = [
        {'id': 1, 'name': 'Крючкова Ксения'},
]
    context_data = {
        'page_title': 'О проекте',
        'assets': faker, # Передаем весь список
    }
    return render(request, 'gallery/about.html', context_data)

#def home(request):
    # Имитация данных из базы (список словарей)
 #   fake_database = [
  #      {'id': 1, 'name': 'Sci-Fi Helmet', 'file_size': '15 MB'},
   #     {'id': 2, 'name': 'Old Chair', 'file_size': '2 MB'},
    #    {'id': 3, 'name': 'Cyber Truck', 'file_size': '10 MB'},
     #   {'id': 3, 'name': 'Fake Faker', 'file_size': '15 MB'},
#]
   # context_data = {
    #    'page_title': 'Главная Галерея',
     #   'assets': fake_database, # Передаем весь список
    #}
    #return render(request, 'gallery/index.html', context_data)

from django.core.paginator import Paginator # 1. Импорт

def home(request):
    # 1. Получаем параметры из URL (GET-запроса)
    # Если параметра нет, вернет None (или пустую строку, если мы так настроили)
    search_query = request.GET.get('q', '')
    ordering = request.GET.get('ordering', 'new') # По умолчанию 'new'
    # 2. Базовый запрос: Берем ВСЕ
    assets = Asset.objects.all()
    # 3. Применяем поиск (если пользователь что-то ввел)
    if search_query:
        # icontains = Case Insensitive Contains (содержит, без учета регистра)
        # Если бы у нас было поле 'description', мы бы использовали Q:
        # assets = assets.filter(Q(title__icontains=search_query) | Q(description__icontains=search_query))
        assets = assets.filter(title__icontains=search_query)
    # 4. Применяем сортировку
    if ordering == 'old':
        assets = assets.order_by('created_at') # От старых к новым
    elif ordering == 'name':
        assets = assets.order_by('title')
    else:
    # По умолчанию (new) - свежие сверху
        assets = assets.order_by('-created_at')
# 5. Отдаем результат
    paginator = Paginator(assets, 8)
    # Получаем номер страницы из URL (например, ?page=2)
    page_number = request.GET.get('page')
    # Получаем конкретный кусочек данных (объект Page)
    page_obj = paginator.get_page(page_number)
    context_data = {
        'page_title': 'Главная Галерея',
        # 'assets': assets,  <-- ЭТУ СТРОКУ УДАЛИТЬ!
        'page_obj': page_obj, # <-- ВМЕСТО НЕЁ ЭТУ
    }
    return render(request, 'gallery/index.html', context_data)

from django.contrib import messages 
def upload(request):
    if request.method == 'POST':
        form = AssetForm(request.POST, request.FILES)
        if form.is_valid():
            # 1. Создаем объект, но пока НЕ сохраняем в базу (commit=False)
            new_asset = form.save(commit=False)
            # 2. Обрабатываем картинку из скрытого поля
            image_data = request.POST.get('image_data') # Получаем строку Base64
            if image_data:
                # Формат строки: "data:image/jpeg;base64,/9j/4AAQSkZJRg..."
                # Нам нужно отрезать заголовок "data:image/jpeg;base64,"
                format, imgstr = image_data.split(';base64,')
                ext = format.split('/')[-1] # получаем "jpeg"
                # Декодируем текст в байты
                data = base64.b64decode(imgstr)
                # Создаем имя файла (берем имя модели + .jpg)
                file_name = f"{new_asset.title}_thumb.{ext}"
                # Сохраняем байты в поле image
                # ContentFile превращает байты в объект, который понимает Django FileField
                new_asset.image.save(file_name, ContentFile(data), save=False)
            # 3. Финальное сохранение в БД
            new_asset.save()
            messages.success(request, f'Модель "{new_asset.title}" успешно загружена!')
            return redirect('home')
    else:
        form = AssetForm()
    return render(request, 'gallery/upload.html', {'form': form})
