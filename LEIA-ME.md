# Preço 3D (app Android)

Calculadora de preço de venda para peças impressas em 3D. O GitHub compila o APK sozinho.

## Como gerar o APK

1. Crie uma conta em github.com, se ainda não tiver.
2. Clique em "New repository", dê o nome `preco-3d`, deixe "Public" ou "Private" e crie.
3. Na página do repositório vazio, clique em "uploading an existing file".
4. Descompacte o zip e arraste para lá TUDO o que estiver dentro da pasta `preco3d-app`: as pastas `www`, `assets`, `.github` e os arquivos soltos.
   - A pasta `.github` pode ficar escondida. No Mac, aperte Cmd+Shift+. no Finder. No Windows, ative "Itens ocultos" no Explorer.
   - Se o GitHub não aceitar a pasta `.github`, crie o arquivo à mão: "Add file" > "Create new file", digite `.github/workflows/apk.yml` no nome e cole o conteúdo do arquivo `apk.yml` do zip.
5. Clique em "Commit changes".
6. Abra a aba "Actions". O trabalho "Gerar APK" começa sozinho e leva uns 5 a 10 minutos.
7. Quando ficar verde, clique nele e, no fim da página, em "Artifacts", baixe `Preco-3D-apk`. É um zip com o `app-debug.apk` dentro.

## Instalar no celular

1. Passe o `app-debug.apk` para o celular (WhatsApp, e-mail, cabo ou Drive).
2. Abra o arquivo. O Android vai pedir para permitir instalar apps de fonte desconhecida. Permita só para esse app.
3. Pronto, o ícone "Preço 3D" aparece no celular.

## Observações

- Os valores salvos ficam só no celular em que você usa o app.
- Funciona sem internet. Sem internet as fontes caem para a fonte padrão do Android.
- Para mudar a calculadora, edite `www/index.html` no GitHub. Cada alteração gera um APK novo.
- Esse APK é para uso seu. Para publicar na Play Store seria preciso assinar o app com uma chave própria.
