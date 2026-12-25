(function () {
  var target = document.getElementById('numaken-content');
  if (!target) {
    target = document.createElement('div');
    target.id = 'numaken-content';
    document.currentScript.parentNode.insertBefore(target, document.currentScript.nextSibling);
  }
  fetch('https://horideee.github.io/numaken-homepage/content.txt')
    .then(function (response) { return response.text(); })
    .then(function (text) { target.textContent = text; })
    .catch(function (error) { console.error(error); });
})();
