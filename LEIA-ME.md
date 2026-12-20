# Modu Store Lab (app Android)

Calculadora de preço de venda para peças impressas em 3D, com a identidade da Modu Store Lab. O GitHub compila o APK sozinho a cada alteração enviada.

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
3. Pronto, o ícone da Modu Store Lab aparece no celular.

## Observações

- Os valores salvos ficam só no celular em que você usa o app.
- Funciona sem internet. As fontes estão dentro do app.
- Para mudar a calculadora, edite os arquivos da pasta `www` (`index.html`, `app.css` e `app.js`) no GitHub. Cada alteração gera um APK novo.
- Esse APK é para uso seu. Para publicar na Play Store seria preciso assinar o app com uma chave própria.

## Atualizar o app já instalado

A partir desta versão, todos os APKs saem assinados com a mesma chave (`debug.keystore`). Assim cada APK novo instala por cima do anterior e mantém as peças salvas. Só o primeiro APK desta versão precisa de um passo a mais: desinstale o app antigo antes de instalar, porque ele foi assinado com outra chave.

## Versão para site (computador)

A pasta `www` é também o site. Em telas largas ele mostra um menu lateral e as telas em colunas. Pelo navegador (Chrome ou Edge) dá para instalar como app, pelo ícone na barra de endereço, e ele abre em janela própria e funciona sem internet.

Para colocar no ar, escolha um caminho:

1. **Arrastar e soltar (mais simples, grátis).** Em app.netlify.com/drop, arraste a pasta `www` (ou o conteúdo do arquivo `modu-store-lab-site.zip` descompactado). Você recebe um endereço na hora.
2. **GitHub Pages.** No plano grátis o GitHub só publica site de repositório público. Se o repositório for público, ou se o seu plano permitir, vá em Settings > Pages > Source: GitHub Actions, depois em Actions > "Publicar o site" > Run workflow. O endereço fica no formato `https://seu-usuario.github.io/nome-do-repositorio/`.

Sempre que a calculadora mudar, publique de novo.
